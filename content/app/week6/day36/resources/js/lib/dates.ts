const DAY_MS = 24 * 60 * 60 * 1000;

// A day is written YYYY-MM-DD and read as midnight UTC, so no time zone and no change to summer time
// can add or remove an hour between two days.
function parseDay(day: string): number {
    const time = Date.parse(day);

    if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || Number.isNaN(time)) {
        throw new Error(`Not a YYYY-MM-DD date: ${day}`);
    }

    return time;
}

export function nightsBetween(checkIn: string, checkOut: string): number {
    return Math.round((parseDay(checkOut) - parseDay(checkIn)) / DAY_MS);
}

export function nightsLabel(nights: number): string {
    return nights === 1 ? '1 night' : `${nights} nights`;
}
