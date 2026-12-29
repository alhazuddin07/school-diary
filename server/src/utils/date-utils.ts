const DHAKA_TIMEZONE = "Asia/Dhaka";

/**
 * Returns the current calendar date in Asia/Dhaka (UTC+6) as YYYY-MM-DD.
 */
export const getDhakaDateKey = (date: Date = new Date()): string => {
    return new Intl.DateTimeFormat("en-CA", {
        timeZone: DHAKA_TIMEZONE,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).format(date);
};

/**
 * Returns UTC midnight start and end Date objects corresponding to today's
 * calendar date in Asia/Dhaka (matching how dateKey strings are stored as UTC midnight).
 */
export const getDhakaTodayUtcRange = (): {
    todayKey: string;
    startOfToday: Date;
    endOfToday: Date;
} => {
    const todayKey = getDhakaDateKey();
    const startOfToday = new Date(`${todayKey}T00:00:00.000Z`);
    const endOfToday = new Date(`${todayKey}T23:59:59.999Z`);
    return { todayKey, startOfToday, endOfToday };
};

/**
 * Returns the lowercase English day-of-week name in Asia/Dhaka.
 */
export const getDhakaDayOfWeek = (date: Date = new Date()): string => {
    return new Intl.DateTimeFormat("en-US", {
        timeZone: DHAKA_TIMEZONE,
        weekday: "long",
    })
        .format(date)
        .toLowerCase();
};

/**
 * Returns the current calendar date (YYYY-MM-DD), 24-hour time (HH:MM),
 * and minutes since midnight (0-1439) in Asia/Dhaka (UTC+6).
 */
export const getDhakaDateTimeNow = (
    date: Date = new Date()
): {
    dateKey: string;
    timeKey: string;
    minutes: number;
} => {
    const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: DHAKA_TIMEZONE,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
    }).formatToParts(date);

    const getPart = (type: Intl.DateTimeFormatPartTypes): string =>
        parts.find((p) => p.type === type)?.value ?? "00";

    const year = getPart("year");
    const month = getPart("month");
    const day = getPart("day");
    const hour = getPart("hour");
    const minute = getPart("minute");

    return {
        dateKey: `${year}-${month}-${day}`,
        timeKey: `${hour}:${minute}`,
        minutes: Number(hour) * 60 + Number(minute),
    };
};
