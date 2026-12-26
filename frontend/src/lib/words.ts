import type { Repeat } from "@/api/types";

export const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/** "1 project", "12 projects" */
export function plural(count: number, one: string, many = `${one}s`): string {
  return `${count} ${count === 1 ? one : many}`;
}

function ordinal(day: number): string {
  const ending = Math.floor(day / 10) === 1 ? "th" : (["th", "st", "nd", "rd"][day % 10] ?? "th");
  return `${day}${ending}`;
}

interface Repeats {
  repeat: Repeat;
  weekdays: number[] | null;
  month_day: number | null;
}

export function describeRepeat({ repeat, weekdays, month_day }: Repeats): string {
  if (repeat === "daily") return "Every day";
  if (repeat === "weekly") return `Weekly on ${(weekdays ?? []).map((day) => WEEKDAYS[day]).join(", ")}`;
  return `Monthly on the ${ordinal(month_day ?? 1)}`;
}

/** The first letters of the first and last name. */
export function initials(name: string): string {
  const words = name.trim().split(/\s+/);
  const letters = words.length > 1 ? [words[0], words.at(-1)] : words;
  return letters.map((word) => (word ?? "").charAt(0).toUpperCase()).join("");
}
