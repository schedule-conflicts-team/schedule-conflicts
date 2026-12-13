import { dateKey, isoWeekNumber, scheduleTimeZone, today, weekDates } from "./dates.js";
import { readDemoSchedule } from "./mock-data.js";

const byId = (id) => document.getElementById(id);
const desktopLayout = window.matchMedia("(min-width: 1025px)");
const calendar = byId("schedule-calendar");
const publicationDate = byId("publication-date");
const lessonCount = byId("lesson-count");
const lessonTemplate = byId("lesson-template");
const statusPanel = byId("schedule-state");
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

const selectedDate = today();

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
    byId("current-week").textContent = weekRangeFormat.formatRange(week[0], week[6]);
    byId("current-day").textContent = calendarDateFormat.format(selectedDate);
    byId("parity-week").textContent = isoWeekNumber(selectedDate) % 2 === 0
        ? "Чётная неделя"
        : "Нечётная неделя";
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

function renderEmptySchedule() {
    byId("schedule-state-title").textContent = "Сегодня занятий нет";
    statusPanel.hidden = false;
    calendar.hidden = true;
    lessonCount.textContent = "";
}

function renderResponse(data, week, isDesktop) {
    const generatedAt = new Date(data.publication.generated_at);
    publicationDate.textContent = `Сформировано ${publicationDateFormat.format(generatedAt)}`;
    publicationDate.hidden = false;

    if (data.lessons.length === 0) {
        renderEmptySchedule();
        return;
    }

    renderCalendar(week, data.lessons);
    const count = data.lessons.length;
    const period = isDesktop ? "неделю" : "день";
    lessonCount.textContent = `${count} ${lessonForms[pluralRules.select(count)]} за ${period}`;
    statusPanel.hidden = true;
    calendar.hidden = false;
}

function loadSchedule() {
    const week = weekDates(selectedDate);
    const isDesktop = desktopLayout.matches;
    const query = {
        date_from: dateKey(isDesktop ? week[0] : selectedDate),
        date_to: dateKey(isDesktop ? week[6] : selectedDate),
    };

    renderDates(week);
    renderResponse(readDemoSchedule(query), week, isDesktop);
}

desktopLayout.addEventListener("change", loadSchedule);

loadSchedule();
