import { expect, test } from "vitest";
import { describeRepeat, initials, plural } from "./words";

test("repeats in plain words", () => {
  expect(describeRepeat({ repeat: "daily", weekdays: null, month_day: null })).toBe("Every day");
  expect(describeRepeat({ repeat: "weekly", weekdays: [0, 3], month_day: null })).toBe("Weekly on Mon, Thu");
  expect(describeRepeat({ repeat: "monthly", weekdays: null, month_day: 1 })).toBe("Monthly on the 1st");
});

test.each([
  [2, "2nd"], [3, "3rd"], [4, "4th"], [11, "11th"], [12, "12th"], [13, "13th"], [21, "21st"], [22, "22nd"], [31, "31st"],
])("the %i is written %s", (day, text) => {
  expect(describeRepeat({ repeat: "monthly", weekdays: null, month_day: day })).toBe(`Monthly on the ${text}`);
});

test("counts", () => {
  expect(plural(1, "project")).toBe("1 project");
  expect(plural(12, "project")).toBe("12 projects");
  expect(plural(0, "activity", "activities")).toBe("0 activities");
});

test("initials", () => {
  expect(initials("Marc")).toBe("M");
  expect(initials("Laura Garcia Mas")).toBe("LM");
  expect(initials("  ")).toBe("");
});
