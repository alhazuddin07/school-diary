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
