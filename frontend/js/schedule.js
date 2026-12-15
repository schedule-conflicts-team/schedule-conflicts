import { fetchSchedule } from "./api.js";
import { addDays, dateKey, isoWeekNumber, scheduleTimeZone, today, weekDates } from "./dates.js";
import { readDemoSchedule } from "./mock-data.js";

const byId = (id) => document.getElementById(id);
const desktopLayout = window.matchMedia("(min-width: 1025px)");
const source = byId("data-source");
const dateInput = byId("schedule-date-input");
const dayStrip = byId("schedule-days");
const calendar = byId("schedule-calendar");
const publicationDate = byId("publication-date");
const lessonCount = byId("lesson-count");
const lessonTemplate = byId("lesson-template");
const statusPanel = byId("schedule-state");
const statusAction = byId("schedule-state-action");
const filterButton = byId("schedule-filter");
const filterDialog = byId("filter-dialog");
const filterSearch = byId("filter-search");
const filterReset = byId("filter-reset");
const filterTemplate = byId("filter-option-template");

const filterFields = [
    { parameter: "group_id", key: "groups", section: byId("filter-groups"), any: "Все группы" },
    { parameter: "teacher_id", key: "teachers", section: byId("filter-teachers"), any: "Все преподаватели" },
    { parameter: "audience_id", key: "auditoriums", section: byId("filter-auditoriums"), any: "Все аудитории" },
];

const calendarDateFormat = new Intl.DateTimeFormat("ru-RU", {
    day: "numeric", month: "long", timeZone: "UTC",
});
const weekRangeFormat = new Intl.DateTimeFormat("ru-RU", {
    day: "numeric", month: "short", timeZone: "UTC",
});
const weekdayFormat = new Intl.DateTimeFormat("ru-RU", { weekday: "long", timeZone: "UTC" });
const publicationDateFormat = new Intl.DateTimeFormat("ru-RU", {
    dateStyle: "long", timeZone: scheduleTimeZone,
});
const pluralRules = new Intl.PluralRules("ru-RU");
const lessonForms = { one: "занятие", few: "занятия", many: "занятий", other: "занятий" };

const statusMessages = {
    loading: ["Загружаем расписание", ""],
    unpublished: ["Расписание ещё не опубликовано", "Оно появится здесь после первой публикации."],
    empty: ["Занятий не найдено", "Попробуйте выбрать другую дату или изменить фильтры."],
    error: ["Не удалось загрузить расписание", "Попробуйте повторить запрос."],
};

let selectedDate = today();
let selectedFilters = {};
let filterOptions = null;
let pendingRequest = null;

function element(tag, className = "", text = "") {
    const node = document.createElement(tag);
    node.className = className;
    node.textContent = text;
    return node;
}

function weekdayName(date) {
    const name = weekdayFormat.format(date);
    return name[0].toLocaleUpperCase("ru") + name.slice(1);
}

function renderDates(week) {
    const selected = dateKey(selectedDate);
    byId("current-week").textContent = weekRangeFormat.formatRange(week[0], week[6]);
    byId("current-day").textContent = calendarDateFormat.format(selectedDate);
    byId("parity-week").textContent = isoWeekNumber(selectedDate) % 2 === 0
        ? "Чётная неделя"
        : "Нечётная неделя";
    dateInput.value = selected;

    if (dayStrip.firstElementChild?.dataset.date !== dateKey(week[0])) {
        const buttons = week.map((date) => {
            const name = weekdayName(date);
            const button = element("button", "day-button");
            button.type = "button";
            button.dataset.date = dateKey(date);
            button.title = `${name}, ${calendarDateFormat.format(date)}`;
            button.append(element("span", "", name.slice(0, 2)), element("strong", "", date.getUTCDate()));
            return button;
        });
        dayStrip.replaceChildren(...buttons);
    }

    for (const button of dayStrip.children) {
        button.classList.toggle("is-active", button.dataset.date === selected);
    }
}

function renderLesson(lesson) {
    const card = lessonTemplate.content.firstElementChild.cloneNode(true);
    card.querySelector(".lesson-time").textContent = `${lesson.time_start}–${lesson.time_end}`;
    card.querySelector(".lesson-name").textContent = lesson.subject.name;
    card.querySelector(".lesson-teacher").textContent = lesson.teacher.name;
    card.querySelector(".lesson-room").textContent = `Ауд. ${lesson.audience.name}`;
    card.querySelector(".lesson-groups").textContent = lesson.groups.map((group) => group.name).join(", ");
    card.querySelector(".lesson-stream").hidden = lesson.groups.length < 2;
    return card;
}

function renderCalendar(week, lessons) {
    const lessonsByDay = new Map();
    const endTimesByStart = new Map();

    for (const lesson of lessons) {
        const start = lesson.time_start;
        const end = lesson.time_end;
        // Если пары с одним началом заканчиваются по-разному, в оси показываем только начало.
        endTimesByStart.set(start, endTimesByStart.has(start) && endTimesByStart.get(start) !== end ? null : end);

        const slots = lessonsByDay.get(lesson.date) ?? new Map();
        const slot = slots.get(start) ?? [];
        slot.push(lesson);
        slots.set(start, slot);
        lessonsByDay.set(lesson.date, slots);
    }

    const startTimes = [...endTimesByStart.keys()].sort();
    const axis = element("div", "schedule-axis");
    axis.append(element("span", "", "Время"));
    for (const start of startTimes) {
        const end = endTimesByStart.get(start);
        axis.append(element("span", "", end ? `${start}–${end}` : start));
    }

    const activeDate = dateKey(selectedDate);
    const days = week.map((date) => {
        const key = dateKey(date);
        const day = element("section", "schedule-day");
        day.dataset.date = key;
        day.classList.toggle("is-active", key === activeDate);

        const heading = element("h3", "schedule-day-heading");
        heading.append(
            element("span", "schedule-day-number", date.getUTCDate()),
            element("span", "", weekdayName(date)),
        );
        day.append(heading);

        const daySlots = lessonsByDay.get(key);
        startTimes.forEach((start, index) => {
            const slot = element("div", "schedule-slot");
            const slotLessons = daySlots?.get(start) ?? [];
            if (!daySlots && index === 0) {
                slot.append(element("p", "schedule-empty-day", "Нет занятий"));
            }
            slot.append(...slotLessons.map(renderLesson));
            day.append(slot);
        });
        return day;
    });

    calendar.style.setProperty("--slot-count", startTimes.length);
    calendar.replaceChildren(axis, ...days);
}

function normalizeSearch(value) {
    return value.toLocaleLowerCase("ru").replaceAll("ё", "е").replace(/[.\s–—-]+/g, "");
}

function renderFilterOptions({ updateSections = false } = {}) {
    const query = normalizeSearch(filterSearch.value);
    let matches = 0;

    for (const { parameter, key, section, any } of filterFields) {
        const entries = (filterOptions?.[key] ?? []).filter(({ name }) => normalizeSearch(name).includes(query));
        matches += entries.length;
        const allowClear = !query || parameter in selectedFilters;
        const options = [{ id: "", name: any }, ...entries];

        const controls = options.map(({ id, name }) => {
            const label = filterTemplate.content.firstElementChild.cloneNode(true);
            const input = label.querySelector("input");
            label.hidden = id === "" && !allowClear;
            input.name = parameter;
            input.value = id;
            input.checked = (selectedFilters[parameter] ?? "") === id;
            label.querySelector("span").textContent = name;
            return label;
        });
        section.querySelector(".filter-count").textContent = entries.length;
        if (entries.length === 0) {
            controls.push(element("p", "filter-no-results", "Ничего не найдено"));
        }
        section.querySelector(".filter-results").replaceChildren(...controls);
        if (updateSections) {
            section.open = query.length > 0 && entries.length > 0;
        }
    }

    byId("filter-empty").hidden = query.length === 0 || matches > 0;
}

function renderFilterButton() {
    const activeCount = Object.keys(selectedFilters).length;
    const labels = filterFields.flatMap(({ parameter, key }) => {
        const match = filterOptions?.[key].find(({ id }) => id === selectedFilters[parameter]);
        return match ? [match.name] : [];
    });
    let label = "Все занятия";
    if (activeCount > 0) {
        label = labels.length === activeCount ? labels.join(" · ") : `Фильтры (${activeCount})`;
    }
    filterButton.textContent = `${label} ▾`;
    filterButton.disabled = activeCount === 0 && !filterFields.some(({ key }) => filterOptions?.[key].length);
    filterReset.hidden = activeCount === 0;
}

function renderStatus(status) {
    const [title, detail] = statusMessages[status];
    byId("schedule-state-title").textContent = title;
    byId("schedule-state-copy").textContent = detail;
    statusAction.hidden = status !== "error";
    statusPanel.hidden = false;
    calendar.hidden = true;
    lessonCount.textContent = "";
}

function renderResponse(data, week, isDesktop) {
    const optionsChanged = JSON.stringify(filterOptions) !== JSON.stringify(data.filters);
    filterOptions = data.filters;
    renderFilterButton();
    if (optionsChanged && filterDialog.open) {
        renderFilterOptions();
    }

    if (data.publication === null) {
        renderStatus("unpublished");
        return;
    }

    const generatedAt = new Date(data.publication.generated_at);
    publicationDate.textContent = `Сформировано ${publicationDateFormat.format(generatedAt)}`;
    publicationDate.hidden = false;

    if (data.lessons.length === 0) {
        renderStatus("empty");
        return;
    }

    renderCalendar(week, data.lessons);
    const count = data.lessons.length;
    const period = isDesktop ? "неделю" : "день";
    lessonCount.textContent = `${count} ${lessonForms[pluralRules.select(count)]} за ${period}`;
    statusPanel.hidden = true;
    calendar.hidden = false;
}

async function loadSchedule() {
    pendingRequest?.abort();
    const request = new AbortController();
    pendingRequest = request;

    const week = weekDates(selectedDate);
    const isDesktop = desktopLayout.matches;
    const query = {
        date_from: dateKey(isDesktop ? week[0] : selectedDate),
        date_to: dateKey(isDesktop ? week[6] : selectedDate),
        ...selectedFilters,
    };

    renderDates(week);
    publicationDate.hidden = true;
    renderStatus("loading");

    try {
        const data = source.value === "server"
            ? await fetchSchedule(query, request.signal)
            : readDemoSchedule(query);

        // Старый ответ не должен изменять ни карточки, ни фильтры, ни статус страницы.
        if (!request.signal.aborted) {
            renderResponse(data, week, isDesktop);
        }
    } catch (error) {
        if (!request.signal.aborted) {
            console.error("Не удалось загрузить расписание", error);
            publicationDate.hidden = true;
            renderStatus("error");
        }
    } finally {
        if (pendingRequest === request) {
            pendingRequest = null;
        }
    }
}

function selectDate(date) {
    if (dateKey(date) !== dateKey(selectedDate)) {
        selectedDate = date;
        loadSchedule();
    }
}

byId("button-prev-week").addEventListener("click", () => selectDate(addDays(selectedDate, -7)));
byId("button-next-week").addEventListener("click", () => selectDate(addDays(selectedDate, 7)));
byId("button-cur-week").addEventListener("click", () => selectDate(today()));
byId("button-prev-day").addEventListener("click", () => selectDate(addDays(selectedDate, -1)));
byId("button-next-day").addEventListener("click", () => selectDate(addDays(selectedDate, 1)));

dateInput.addEventListener("change", () => {
    if (dateInput.validity.valid && dateInput.valueAsDate) {
        selectDate(dateInput.valueAsDate);
    } else {
        dateInput.value = dateKey(selectedDate);
    }
});

dayStrip.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-date]");
    if (button) {
        selectDate(new Date(`${button.dataset.date}T00:00:00Z`));
    }
});

filterButton.addEventListener("click", () => {
    filterSearch.value = "";
    renderFilterOptions({ updateSections: true });
    filterDialog.showModal();
    filterSearch.focus();
});

filterSearch.addEventListener("input", () => renderFilterOptions({ updateSections: true }));
filterDialog.addEventListener("change", ({ target }) => {
    if (target.type !== "radio") {
        return;
    }

    if (target.value) {
        selectedFilters[target.name] = target.value;
    } else {
        delete selectedFilters[target.name];
    }
    target.closest(".filter-results").querySelector('input[value=""]').closest("label").hidden = false;
    renderFilterButton();
    loadSchedule();
});

filterReset.addEventListener("click", () => {
    selectedFilters = {};
    filterSearch.value = "";
    renderFilterOptions({ updateSections: true });
    renderFilterButton();
    filterSearch.focus();
    loadSchedule();
});

source.addEventListener("change", () => {
    selectedFilters = {};
    filterOptions = null;
    renderFilterButton();
    loadSchedule();
});

statusAction.addEventListener("click", loadSchedule);
desktopLayout.addEventListener("change", loadSchedule);

loadSchedule();
