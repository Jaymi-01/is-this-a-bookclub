export const greetings: Record<string, string> = {
  christmas: "Merry Christmas & Happy New Year from ITABC! 🎄✨",
  eid: "Eid Mubarak to all our Muslim Bookworms! 🌙✨",
  valentine: "Happy Valentine's Day! Curl up with a good love story today 💖📚",
  newyear: "Happy New Year! Wishing you 365 days of new pages 🎆🥂",
};

const localDate = (calendar: string) =>
  new Intl.DateTimeFormat("en-US", {
    calendar,
    timeZone: "Africa/Lagos",
    month: "numeric",
    day: "numeric",
  });
const gregorian = localDate("gregory");
const hijri = localDate("islamic-umalqura");

function monthDay(format: Intl.DateTimeFormat, now: Date) {
  const parts = format.formatToParts(now);
  return (
    Number(parts.find((p) => p.type === "month")?.value) * 100 +
    Number(parts.find((p) => p.type === "day")?.value)
  );
}

export function seasonAt(now: Date) {
  const date = monthDay(gregorian, now);
  if (date === 1231 || date <= 107) return "newyear";

  const lunar = monthDay(hijri, now);
  if ((lunar >= 1001 && lunar <= 1003) || (lunar >= 1210 && lunar <= 1213))
    return "eid";
  if (date >= 1201) return "christmas";
  if (date >= 208 && date <= 214) return "valentine";
  return "default";
}

// Existing presets can rotate. Keep custom messages and explicit overrides pinned.
export function themePreference(
  theme: string,
  greeting: string | undefined,
  manual: boolean,
) {
  if (
    manual ||
    (theme !== "default" &&
      greeting !== undefined &&
      greeting !== greetings[theme])
  )
    return theme;
  return "auto";
}
