const apiBase = document.querySelector('meta[name="schedule-api-base"]').content.trim();

export async function fetchSchedule(query, signal) {
    const url = new URL("/api/schedule", apiBase || window.location.href);
    url.search = new URLSearchParams(query);

    const response = await fetch(url, {
        headers: { Accept: "application/json" },
        signal,
    });

    if (!response.ok) {
        throw new Error(`Запрос расписания завершился с HTTP ${response.status}`);
    }

    const data = await response.json();
    const filters = data?.filters;
    if (
        !Array.isArray(data?.lessons) ||
        !Array.isArray(filters?.groups) ||
        !Array.isArray(filters?.teachers) ||
        !Array.isArray(filters?.auditoriums) ||
        (data.publication !== null && typeof data.publication?.generated_at !== "string")
    ) {
        throw new Error("Ответ сервера не соответствует формату расписания");
    }

    return data;
}
