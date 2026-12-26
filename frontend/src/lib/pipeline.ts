/** Ordering and totals on the pipeline board, as plain functions. */

import { STAGES, type Project, type Stage } from "@/api/types";

const STEP = 1000;

export type Columns = Record<Stage, Project[]>;

export function cardsByStage(projects: Project[]): Columns {
  const columns = Object.fromEntries(STAGES.map((stage) => [stage, [] as Project[]])) as Columns;
  for (const project of projects) columns[project.stage].push(project);
  for (const cards of Object.values(columns)) cards.sort((a, b) => a.position - b.position || a.id - b.id);
  return columns;
}

export function totals(projects: Project[]) {
  return {
    count: projects.length,
    budget: projects.reduce((sum, project) => sum + project.budget_cents, 0),
    actual: projects.reduce((sum, project) => sum + project.actual_cost_cents, 0),
  };
}

/** The position that puts a card at this place in a column, between its new neighbours. */
export function positionAt(projects: Project[], id: number, stage: Stage, index: number): number {
  const others = cardsByStage(projects)[stage].filter((project) => project.id !== id);
  const above = others[index - 1]?.position;
  const below = others[index]?.position;
  if (above === undefined && below === undefined) return STEP;
  if (above === undefined) return below! - STEP;
  if (below === undefined) return above + STEP;
  return (above + below) / 2;
}

/** The board after a move, as the server will save it. */
export function moveCard(projects: Project[], id: number, stage: Stage, position: number, today: string): Project[] {
  return projects.map((project) => {
    if (project.id !== id) return project;
    const finish_date = stage === "Done" ? (project.finish_date ?? today) : null;
    const isOpen = stage !== "Done" && stage !== "Dropped";
    const late = isOpen && project.target_date !== null && project.target_date < today;
    return { ...project, stage, position, finish_date, late };
  });
}

/** The ids of the cards in each column. */
export type Order = Record<Stage, number[]>;

/** Puts a dragged card above or below what's under the pointer: a card, or a column by its name. */
export function dragOver(order: Order, id: number, over: number | string, isBelow: boolean): Order {
  if (over === id) return order;
  const stage = STAGES.find((name) => name === over || order[name].includes(over as number));
  if (!stage) return order;
  const moved = Object.fromEntries(STAGES.map((name) => [name, order[name].filter((card) => card !== id)])) as Order;
  const cards = moved[stage];
  const place = stage === over ? 0 : cards.indexOf(over as number);
  cards.splice(isBelow ? (stage === over ? cards.length : place + 1) : place, 0, id);
  return moved;
}

export type ArrowKey = "ArrowUp" | "ArrowDown" | "ArrowLeft" | "ArrowRight";

/** Where one press of an arrow key takes a card. It stops at the edges of the board. */
export function stepCard(columns: Columns, id: number, key: ArrowKey): { stage: Stage; index: number } | null {
  const stage = STAGES.find((name) => columns[name].some((card) => card.id === id));
  if (!stage) return null;
  const index = columns[stage].findIndex((card) => card.id === id);
  if (key === "ArrowUp") return { stage, index: Math.max(index - 1, 0) };
  if (key === "ArrowDown") return { stage, index: Math.min(index + 1, columns[stage].length - 1) };
  const next = STAGES[STAGES.indexOf(stage) + (key === "ArrowRight" ? 1 : -1)];
  return next ? { stage: next, index: Math.min(index, columns[next].length) } : { stage, index };
}
