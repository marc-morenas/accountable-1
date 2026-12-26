import { describe, expect, test } from "vitest";
import type { Project, Stage } from "@/api/types";
import { cardsByStage, dragOver, moveCard, positionAt, stepCard, totals } from "./pipeline";

const card = (id: number, stage: Stage, position: number, budget_cents = 100, actual_cost_cents = 10) =>
  ({ id, stage, position, budget_cents, actual_cost_cents, finish_date: null, target_date: null }) as unknown as Project;

const board = [card(3, "Idea", 3000), card(1, "Idea", 1000), card(2, "Idea", 2000), card(4, "Quoted", 1000, 900, 0)];
const ids = (projects: Project[], stage: Stage) => cardsByStage(projects)[stage].map((p) => p.id);
const today = "2026-12-20";

test("cards are in position order, and every stage has a column", () => {
  expect(ids(board, "Idea")).toEqual([1, 2, 3]);
  expect(Object.keys(cardsByStage([]))).toEqual(["Idea", "Quoted", "Planned", "In progress", "Done", "Dropped"]);
});

describe("a card stays exactly where it's dropped", () => {
  test.each([
    ["top of another column", 4, "Idea", 0, [4, 1, 2, 3]],
    ["middle of another column", 4, "Idea", 2, [1, 2, 4, 3]],
    ["bottom of another column", 4, "Idea", 3, [1, 2, 3, 4]],
    ["down its own column", 1, "Idea", 1, [2, 1, 3]],
    ["bottom of its own column", 1, "Idea", 2, [2, 3, 1]],
    ["up its own column", 3, "Idea", 0, [3, 1, 2]],
    ["an empty column", 1, "Dropped", 0, [1]],
  ] as const)("%s", (_name, id, stage, index, expected) => {
    const position = positionAt(board, id, stage, index);
    const moved = moveCard(board, id, stage, position, today);
    expect(ids(moved, stage)).toEqual(expected);
  });
});

test("moving a card changes the column and board totals", () => {
  const before = cardsByStage(board);
  expect(totals(before.Idea)).toEqual({ count: 3, budget: 300, actual: 30 });
  const after = cardsByStage(moveCard(board, 4, "Idea", 500, today));
  expect(totals(after.Idea)).toEqual({ count: 4, budget: 1200, actual: 30 });
  expect(totals(after.Quoted)).toEqual({ count: 0, budget: 0, actual: 0 });
});

test("a move leaves the original alone, so it can be rolled back", () => {
  const copy = structuredClone(board);
  moveCard(board, 1, "Done", 1, today);
  expect(board).toEqual(copy);
});

test("a card dropped in Done is finished today, and one that leaves isn't", () => {
  const done = moveCard(board, 1, "Done", 1, today);
  expect(done.find((p) => p.id === 1)?.finish_date).toBe(today);
  const earlier = done.map((p) => (p.id === 1 ? { ...p, finish_date: "2026-12-01" } : p));
  expect(moveCard(earlier, 1, "Done", 5, today).find((p) => p.id === 1)?.finish_date).toBe("2026-12-01");
  expect(moveCard(done, 1, "Idea", 1, today).find((p) => p.id === 1)?.finish_date).toBeNull();
});

test("a finished card is no longer late, and is again if it's reopened", () => {
  const late = board.map((p) => ({ ...p, target_date: "2026-12-01", late: true }));
  const done = moveCard(late, 1, "Done", 1, today);
  expect(done.find((p) => p.id === 1)?.late).toBe(false);
  expect(moveCard(done, 1, "Idea", 1, today).find((p) => p.id === 1)?.late).toBe(true);
});

describe("keyboard steps", () => {
  test.each([
    ["ArrowDown", 1, "Idea", 1],
    ["ArrowUp", 1, "Idea", 0],
    ["ArrowDown", 3, "Idea", 2],
    ["ArrowRight", 3, "Quoted", 1],
    ["ArrowRight", 1, "Quoted", 0],
    ["ArrowLeft", 1, "Idea", 0],
    ["ArrowLeft", 4, "Idea", 0],
  ] as const)("%s with card %i goes to %s, place %i", (key, id, stage, index) => {
    expect(stepCard(cardsByStage(board), id, key)).toEqual({ stage, index });
  });
});

describe("a dragged card", () => {
  const order = { Idea: [1, 2, 3], Quoted: [4], Planned: [], "In progress": [], Done: [], Dropped: [] };
  test.each([
    ["above the first card of another column", 1, 4, false, "Quoted", [1, 4]],
    ["below it", 1, 4, true, "Quoted", [4, 1]],
    ["above a card further down its own column", 1, 3, false, "Idea", [2, 1, 3]],
    ["below the last card of its own column", 1, 3, true, "Idea", [2, 3, 1]],
    ["above the first card of its own column", 3, 1, false, "Idea", [3, 1, 2]],
    ["over an empty column", 2, "Done", true, "Done", [2]],
    ["at the end of a column", 4, "Idea", true, "Idea", [1, 2, 3, 4]],
    ["over the heading of a column", 4, "Idea", false, "Idea", [4, 1, 2, 3]],
  ] as const)("%s", (_name, id, over, isBelow, stage, expected) => {
    const moved = dragOver(order, id, over, isBelow);
    expect(moved[stage]).toEqual(expected);
    expect(Object.values(moved).flat().sort()).toEqual([1, 2, 3, 4]);
  });

  test("over itself or outside the board stays put", () => {
    expect(dragOver(order, 1, 1, true)).toEqual(order);
    expect(dragOver(order, 1, "Elsewhere", true)).toEqual(order);
  });
});
