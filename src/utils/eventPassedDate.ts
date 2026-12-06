const isEventDatePassed = (
    eventDate: Date | string,
    now: Date = new Date()
): boolean => {
    const eventTime = new Date(eventDate).getTime();
    const currentTime = now.getTime();

    if (Number.isNaN(eventTime)) {
        const error = new Error("Invalid event date");
        error.statusCode = 400;
        throw error;
    }

    // ইভেন্টের সময় বর্তমান সময়ের চেয়ে আগে হলে true
    return eventTime < currentTime;
};

const isPastCalendarDayUTC = (
    eventDate: Date | string,
    now: Date = new Date()
): boolean => {
    const eventMs = new Date(eventDate).getTime();
    if (Number.isNaN(eventMs)) {
        const error = new Error("Invalid event date");
        error.statusCode = 400;
        throw error;
    }

    const eventDay = new Date(eventMs).toISOString().slice(0, 10); // "YYYY-MM-DD"
    const todayDay = now.toISOString().slice(0, 10);               // "YYYY-MM-DD"

    return eventDay < todayDay;
};

export const eventPassedDate = {
    isEventDatePassed,
    isPastCalendarDayUTC
}

