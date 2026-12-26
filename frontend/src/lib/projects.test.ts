import { expect, test } from "vitest";
import type { Project } from "@/api/types";
import { finishLabel, overBudgetLabel } from "./projects";

const project = (values: Partial<Project>) => ({ stage: "Done", target_date: null, ...values }) as Project;

test("how a finished project compares with its target", () => {
  expect(finishLabel(project({ finish_status: "on_time", target_date: "2026-12-20", finish_date: "2026-12-20" }))).toBe("Finished on time");
  expect(finishLabel(project({ finish_status: "late", target_date: "2026-12-10", finish_date: "2026-12-20" }))).toBe("Finished 10 days late");
  expect(finishLabel(project({ finish_status: "late", target_date: "2026-12-19", finish_date: "2026-12-20" }))).toBe("Finished 1 day late");
  expect(finishLabel(project({ finish_status: null, finish_date: "2026-12-20" }))).toBe("Finished");
  expect(finishLabel(project({ stage: "Planned", finish_status: null }))).toBeNull();
});

test("how far over budget", () => {
  expect(overBudgetLabel(project({ over_budget: true, budget_cents: 10_000, actual_cost_cents: 42_000 }))).toBe("Over budget by €320");
  expect(overBudgetLabel(project({ over_budget: false, budget_cents: 10_000, actual_cost_cents: 100 }))).toBeNull();
});
