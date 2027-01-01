import type { Row } from "write-excel-file/browser";

export interface Registration {
  name: string;
  email: string;
  whatsapp: string;
  favoriteGenre: string;
  age?: string;
  createdAt: { toDate(): Date } | null;
}

const day = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Africa/Lagos",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
const time = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Africa/Lagos",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

export const registrationDay = (date: Date) => day.format(date);

function addEmail(set: Set<string>, email: string) {
  const key = email?.trim().toLowerCase();
  if (key) set.add(key);
}

export function distinctEmails(requests: Registration[]) {
  const emails = new Set<string>();
  for (const request of requests) addEmail(emails, request.email);
  return emails.size;
}

const header = (...labels: string[]): Row =>
  labels.map((value) => ({
    value,
    fontWeight: "bold",
    backgroundColor: "#173C32",
    textColor: "#FAF6EB",
  }));

export function registrationSheets(requests: Registration[]) {
  const months = new Map<string, { total: number; emails: Set<string> }>();
  const rows: Row[] = [
    header(
      "No.",
      "Name",
      "Email",
      "WhatsApp",
      "Age",
      "Favourite genre",
      "Registered (WAT)",
    ),
  ];
  requests.forEach((request, index) => {
    const date = request.createdAt?.toDate?.();
    const dayKey = date ? registrationDay(date) : "";
    const month = dayKey.slice(0, 7) || "Unknown date";
    const group = months.get(month) ?? { total: 0, emails: new Set<string>() };
    group.total++;
    addEmail(group.emails, request.email);
    months.set(month, group);
    rows.push([
      index + 1,
      request.name,
      request.email,
      String(request.whatsapp ?? ""),
      request.age ?? "",
      request.favoriteGenre,
      date ? dayKey + " " + time.format(date) : "",
    ]);
  });
  const summary: Row[] = [
    header("Saved registrations", "Requests", "Distinct emails"),
    ["All months", requests.length, distinctEmails(requests)],
    [],
    header("Month (WAT)", "Requests", "Distinct emails"),
    ...Array.from(months.keys())
      .sort()
      .map((month) => {
        const group = months.get(month)!;
        return [month, group.total, group.emails.size];
      }),
  ];
  return [
    {
      sheet: "Summary",
      data: summary,
      columns: [28, 18, 22].map((width) => ({ width })),
    },
    {
      sheet: "Registrations",
      data: rows,
      stickyRowsCount: 1,
      autoFilter: {
        from: { row: 1, column: 1 },
        to: { row: rows.length, column: rows[0].length },
      },
      columns: [9, 30, 42, 22, 9, 24, 26].map((width) => ({ width })),
    },
  ];
}
