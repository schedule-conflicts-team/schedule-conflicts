import { addDays, dateKey, today, weekStart } from "./dates.js";

function demoId(number) {
    return `00000000-0000-4000-8000-${String(number).padStart(12, "0")}`;
}

function reference(number, name) {
    return { id: demoId(number), name };
}

const groups = {
    ivt21: reference(1, "ИВТ-21"),
    ivt22: reference(2, "ИВТ-22"),
    pi21: reference(3, "ПИ-21"),
};

const teachers = {
    orlova: reference(11, "Е. В. Орлова"),
    sokolov: reference(12, "М. А. Соколов"),
    kim: reference(13, "А. И. Ким"),
};

const auditoriums = {
    room204: reference(21, "204"),
    room312: reference(22, "312"),
    room407: reference(23, "407"),
};

const subjects = {
    discrete: reference(31, "Дискретная математика"),
    databases: reference(32, "Базы данных"),
    algorithms: reference(33, "Алгоритмы и структуры данных"),
    algebra: reference(34, "Линейная алгебра"),
    english: reference(35, "Английский язык"),
};

const firstSlot = ["09:00", "10:30"];
const secondSlot = ["10:45", "12:15"];
const thirdSlot = ["13:00", "14:30"];

function example(dayOfWeek, [time_start, time_end], subject, teacher, audience, groups) {
    return { dayOfWeek, time_start, time_end, subject, teacher, audience, groups };
}

// В каждой строке заданы день от понедельника, время и содержимое карточки.
const examples = [
    example(0, firstSlot, subjects.discrete, teachers.orlova, auditoriums.room204, [groups.ivt21, groups.ivt22]),
    example(0, firstSlot, subjects.english, teachers.kim, auditoriums.room407, [groups.pi21]),
    example(0, secondSlot, subjects.databases, teachers.sokolov, auditoriums.room312, [groups.ivt22]),
    example(1, firstSlot, subjects.discrete, teachers.orlova, auditoriums.room312, [groups.ivt21]),
    example(1, thirdSlot, subjects.algorithms, teachers.sokolov, auditoriums.room312, [groups.ivt22]),
    example(2, firstSlot, subjects.algebra, teachers.orlova, auditoriums.room204, [groups.ivt21, groups.ivt22, groups.pi21]),
    example(2, secondSlot, subjects.english, teachers.kim, auditoriums.room407, [groups.ivt22]),
    example(3, secondSlot, subjects.databases, teachers.sokolov, auditoriums.room312, [groups.pi21]),
    example(3, thirdSlot, subjects.discrete, teachers.orlova, auditoriums.room204, [groups.ivt22]),
    example(4, firstSlot, subjects.algorithms, teachers.sokolov, auditoriums.room312, [groups.ivt21, groups.pi21]),
    example(4, thirdSlot, subjects.english, teachers.kim, auditoriums.room407, [groups.ivt21]),
    example(5, secondSlot, subjects.algebra, teachers.orlova, auditoriums.room204, [groups.pi21]),
];

function sortReferences(entries) {
    return Object.values(entries).sort((left, right) => left.name.localeCompare(right.name, "ru"));
}

function makeDemoPublication() {
    const monday = weekStart(today());
    const weeks = [examples.slice(1), examples, examples.slice(0, -1)];
    const lessons = weeks.flatMap((week, weekIndex) => week.map(({ dayOfWeek, ...lesson }, lessonIndex) => ({
        ...lesson,
        id: demoId(100 + weekIndex * examples.length + lessonIndex),
        date: dateKey(addDays(monday, (weekIndex - 1) * 7 + dayOfWeek)),
    })));

    return {
        publication: {
            id: demoId(99),
            number: 1,
            generated_at: new Date().toISOString(),
            period: {
                date_from: lessons[0].date,
                date_to: lessons.at(-1).date,
            },
        },
        filters: {
            groups: sortReferences(groups),
            teachers: sortReferences(teachers),
            auditoriums: sortReferences(auditoriums),
        },
        lessons,
    };
}

const demo = makeDemoPublication();

export function readDemoSchedule({ date_from, date_to, group_id, teacher_id, audience_id }) {
    const lessons = demo.lessons.filter((lesson) => (
        lesson.date >= date_from && lesson.date <= date_to &&
        (!group_id || lesson.groups.some((group) => group.id === group_id)) &&
        (!teacher_id || lesson.teacher.id === teacher_id) &&
        (!audience_id || lesson.audience.id === audience_id)
    ));

    return { ...demo, lessons };
}
