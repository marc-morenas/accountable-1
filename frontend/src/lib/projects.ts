import type { Project } from "@/api/types";
import { daysBetween } from "./dates";
import { formatMoney } from "./money";
import { plural } from "./words";

export function finishLabel(project: Project): string | null {
  if (project.stage !== "Done") return null;
  if (project.finish_status === "on_time") return "Finished on time";
  if (project.finish_status === "late") return `Finished ${plural(daysBetween(project.target_date!, project.finish_date!), "day")} late`;
  return "Finished";
}

export const overBudgetLabel = (project: Project): string | null =>
  project.over_budget ? `Over budget by ${formatMoney(project.actual_cost_cents - project.budget_cents)}` : null;
