import { describe, expect, test } from "vitest";
import { centsToInput, formatMoney, parseMoney } from "./money";

describe("formatMoney", () => {
  test.each([
    [125000, "€1,250"],
    [125050, "€1,250.50"],
    [0, "€0"],
    [5, "€0.05"],
    [1_800_000, "€18,000"],
    [123456789, "€1,234,567.89"],
  ])("%i cents is %s", (cents, text) => {
    expect(formatMoney(cents)).toBe(text);
  });
});

describe("parseMoney", () => {
  test.each([
    ["1250", 125000],
    ["1250.5", 125050],
    ["1,250.50", 125050],
    ["1,250", 125000],
    ["1250,50", 125050],
    ["€ 80", 8000],
    ["0", 0],
    ["1.10", 110],
    ["4.35", 435],
    ["1.005", null],
    ["0.1", 10],
    ["", null],
    ["-5", null],
    ["12 apples", null],
    ["1,25,0", null],
    ["99999999999999", null],
  ])("%s", (text, cents) => {
    expect(parseMoney(text)).toBe(cents);
  });

  test("every number of cents survives being shown in a form and read back", () => {
    for (let cents = 0; cents < 30_000; cents += 7) {
      expect(parseMoney(centsToInput(cents))).toBe(cents);
    }
  });
});
