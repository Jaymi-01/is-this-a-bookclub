// Lagos observes WAT (UTC+1) year-round. Use UTC arithmetic for calendar days.
const hour = 3_600_000;

function lastSaturday(year: number, month: number) {
  const last = new Date(Date.UTC(year, month + 1, 0, 13)); // 2 pm WAT
  last.setUTCDate(last.getUTCDate() - ((last.getUTCDay() + 1) % 7));
  return last.getTime();
}

export function nextMeeting(customDate: string, now: number): number | null {
  if (customDate) {
    // The admin datetime-local field stores a Lagos wall time without an offset.
    const zoned = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(customDate);
    const target = Date.parse(zoned ? customDate : customDate + "+01:00");
    return target > now ? target : null;
  }

  const lagos = new Date(now + hour);
  const year = lagos.getUTCFullYear();
  const month = lagos.getUTCMonth();
  const target = lastSaturday(year, month);
  return target > now ? target : lastSaturday(year, month + 1);
}
