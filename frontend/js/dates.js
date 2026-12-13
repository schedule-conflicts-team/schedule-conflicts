export const scheduleTimeZone = "Europe/Moscow";

const dayInMilliseconds = 24 * 60 * 60 * 1000;
const todayFormat = new Intl.DateTimeFormat("sv-SE", {
    timeZone: scheduleTimeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
});

export function today() {
    return new Date(`${todayFormat.format(new Date())}T00:00:00Z`);
}

export function dateKey(date) {
    return date.toISOString().slice(0, 10);
}

export function addDays(date, days) {
    const result = new Date(date);
    result.setUTCDate(result.getUTCDate() + days);
    return result;
}

export function weekStart(date) {
    return addDays(date, -((date.getUTCDay() + 6) % 7));
}

export function weekDates(date) {
    const monday = weekStart(date);
    return Array.from({ length: 7 }, (_, index) => addDays(monday, index));
}

export function isoWeekNumber(date) {
    const thursday = addDays(weekStart(date), 3);
    const januaryFirst = new Date(thursday);
    januaryFirst.setUTCMonth(0, 1);
    return Math.floor((thursday - januaryFirst) / (7 * dayInMilliseconds)) + 1;
}
