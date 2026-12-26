/**
 * Dates are "YYYY-MM-DD" and moments are "YYYY-MM-DDTHH:MM:SS", both local to the
 * computer that runs Accountable. They're never turned into the browser's time zone.
 */

const DAY = 86_400_000;
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const utc = (date: string) => Date.parse(`${date.slice(0, 10)}T00:00:00Z`);
const monthName = (date: string) => MONTHS[Number(date.slice(5, 7)) - 1]!;
const dayOfMonth = (date: string) => Number(date.slice(8, 10));

export const daysBetween = (from: string, to: string) => Math.round((utc(to) - utc(from)) / DAY);

export const addDays = (date: string, days: number) => new Date(utc(date) + days * DAY).toISOString().slice(0, 10);

/** "18 Dec 2026" */
export const formatDate = (date: string) => `${dayOfMonth(date)} ${shortMonth(date)} ${date.slice(0, 4)}`;

/** "Friday, 18 December" */
export const longDate = (date: string) =>
  `${WEEKDAYS[new Date(utc(date)).getUTCDay()]}, ${dayOfMonth(date)} ${monthName(date)}`;

export const shortMonth = (date: string) => monthName(date).slice(0, 3);

const days = (count: number) => `${count} day${count === 1 ? "" : "s"}`;

/** For something to do: "5 days overdue", "Today", "In 3 days", then the date. */
export function dueLabel(date: string, today: string): string {
  const ahead = daysBetween(today, date);
  if (ahead < 0) return `${days(-ahead)} overdue`;
  if (ahead === 0) return "Today";
  if (ahead === 1) return "Tomorrow";
  return ahead <= 7 ? `In ${days(ahead)}` : formatDate(date);
}

/** For something that happened: "Today, 09:05", "3 days ago", then the date. */
export function momentLabel(at: string, today: string): string {
  const ago = daysBetween(at, today);
  const time = at.slice(11, 16);
  if (ago === 0) return `Today, ${time}`;
  if (ago === 1) return `Yesterday, ${time}`;
  if (ago === -1) return `Tomorrow, ${time}`;
  if (ago < 0) return ago >= -7 ? `In ${days(-ago)}` : formatDate(at);
  return ago <= 7 ? `${days(ago)} ago` : formatDate(at);
}
