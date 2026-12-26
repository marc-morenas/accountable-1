import { describe, expect, test } from "vitest";
import { addDays, daysBetween, dueLabel, formatDate, longDate, momentLabel, shortMonth } from "./dates";

const today = "2026-12-20";

test("dates in tables", () => {
  expect(formatDate("2026-12-18")).toBe("18 Dec 2026");
  expect(formatDate("2026-09-01")).toBe("1 Sep 2026");
});

test("the date line", () => {
  expect(longDate("2026-12-18")).toBe("Friday, 18 December");
});

test("month names for charts", () => {
  expect(shortMonth("2026-09")).toBe("Sep");
});

test("days between, across a clock change and a leap day", () => {
  expect(daysBetween("2026-03-28", "2026-03-30")).toBe(2);
  expect(daysBetween("2028-02-28", "2028-03-01")).toBe(2);
  expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
});

describe("dueLabel", () => {
  test.each([
    ["2026-12-20", "Today"],
    ["2026-12-21", "Tomorrow"],
    ["2026-12-23", "In 3 days"],
    ["2026-12-27", "In 7 days"],
    ["2026-12-28", "28 Dec 2026"],
    ["2026-12-19", "1 day overdue"],
    ["2026-12-15", "5 days overdue"],
  ])("%s is %s", (date, label) => {
    expect(dueLabel(date, today)).toBe(label);
  });
});

describe("momentLabel", () => {
  test.each([
    ["2026-12-20T09:05:00", "Today, 09:05"],
    ["2026-12-19T23:59:00", "Yesterday, 23:59"],
    ["2026-12-17T10:00:00", "3 days ago"],
    ["2026-12-10T10:00:00", "10 Dec 2026"],
    ["2026-12-21T10:00:00", "Tomorrow, 10:00"],
    ["2026-12-25T10:00:00", "In 5 days"],
  ])("%s is %s", (at, label) => {
    expect(momentLabel(at, today)).toBe(label);
  });
});
