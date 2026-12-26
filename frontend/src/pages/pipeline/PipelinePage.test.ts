import { flushPromises } from "@vue/test-utils";
import { beforeEach, expect, test } from "vitest";
import { h } from "vue";
import { Toaster } from "vue-sonner";
import type { Project } from "@/api/types";
import { MARC, button, fakeApi, mountPage, page, refuse } from "@/test/helpers";
import PipelinePage from "./PipelinePage.vue";

const project = (id: number, name: string, values: Partial<Project>): Project => ({
  id, name, owner_id: 1, owner: MARC, provider_id: null, provider_name: null, contact_id: null, contact_name: null,
  stage: "Idea", position: id * 1000, budget_cents: 100_000, actual_cost_cents: 0, target_date: null, finish_date: null,
  notes: null, late: false, over_budget: false, finish_status: null, ...values,
});

let board: Project[];
beforeEach(() => {
  board = [
    project(1, "Shed", {}),
    project(2, "Loft", { late: true, target_date: "2026-12-01" }),
    project(3, "Boiler", { stage: "Quoted", budget_cents: 420_000 }),
    project(4, "Carpet", { stage: "Done", finish_date: "2026-12-10", target_date: "2026-12-05", actual_cost_cents: 110_000, over_budget: true }),
  ];
});

const Page = { render: () => [h(PipelinePage), h(Toaster)] };
const column = (stage: string) => document.querySelector<HTMLElement>(`[data-stage="${stage}"]`)!;
const cards = (stage: string) => [...column(stage).querySelectorAll("[data-card]")].map((card) => card.querySelector("a")!.textContent);

async function press(key: string) {
  document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
  await flushPromises();
}

test("six columns with counts and totals, and the open projects on top", async () => {
  fakeApi({ "GET /projects": () => board });
  await mountPage(Page);
  expect([...document.querySelectorAll("[data-stage]")].map((c) => c.getAttribute("data-stage"))).toEqual([
    "Idea", "Quoted", "Planned", "In progress", "Done", "Dropped",
  ]);
  expect(column("Idea").textContent).toContain("€2,000");
  const summary = document.querySelector("[aria-label='Open projects']")!.textContent!;
  expect(summary).toContain("3");
  expect(summary).toContain("€6,200");
  expect(column("Idea").textContent).toContain("Late");
  // Once Done, a card shows when it was finished, not its target
  expect(column("Done").textContent).toContain("10 Dec 2026");
  expect(column("Done").textContent).not.toContain("5 Dec 2026");
  expect(column("Done").textContent).toContain("Over budget");
});

test("a keyboard move updates the board before the server answers", async () => {
  let answer!: (value: unknown) => void;
  const api = fakeApi({ "GET /projects": () => board, "PATCH /projects/1/move": () => new Promise((resolve) => (answer = resolve)) });
  await mountPage(Page);
  button("Move Shed").focus();
  await press(" ");
  await press("ArrowRight");
  await press("ArrowDown");
  expect(cards("Quoted")).toEqual(["Boiler", "Shed"]);
  expect(document.activeElement).toBe(button("Move Shed"));
  expect(api.changes()).toEqual([]);
  await press(" ");
  expect(cards("Idea")).toEqual(["Loft"]);
  expect(cards("Quoted")).toEqual(["Boiler", "Shed"]);
  expect(column("Quoted").textContent).toContain("€5,200");
  expect(api.changes()[0]!.body).toEqual({ stage: "Quoted", position: 4000 });
  board = board.map((p) => (p.id === 1 ? { ...p, stage: "Quoted", position: 4000 } : p));
  answer({});
  await flushPromises();
  expect(cards("Quoted")).toEqual(["Boiler", "Shed"]);
});

test("Escape puts the card back without saving", async () => {
  const api = fakeApi({ "GET /projects": () => board });
  await mountPage(Page);
  button("Move Shed").focus();
  await press(" ");
  await press("ArrowRight");
  await press("Escape");
  expect(cards("Idea")).toEqual(["Shed", "Loft"]);
  expect(api.changes()).toEqual([]);
});

test("dropping a card where it was saves nothing", async () => {
  const api = fakeApi({ "GET /projects": () => board });
  await mountPage(Page);
  button("Move Shed").focus();
  await press("Enter");
  await press("ArrowDown");
  await press("ArrowUp");
  await press("Enter");
  expect(api.changes()).toEqual([]);
});

test("a card goes back if the save fails", async () => {
  fakeApi({ "GET /projects": () => board, "PATCH /projects/1/move": () => refuse(500, "Something went wrong.") });
  await mountPage(Page);
  button("Move Shed").focus();
  await press(" ");
  await press("ArrowRight");
  await press(" ");
  await flushPromises();
  expect(cards("Idea")).toEqual(["Shed", "Loft"]);
  expect(cards("Quoted")).toEqual(["Boiler"]);
  expect(page()).toContain("Something went wrong.");
});

test("Add project in a column starts with that stage", async () => {
  fakeApi({ "GET /projects": () => board, "GET /people": [], "GET /providers": [] });
  await mountPage(Page);
  button("Add project to Planned").click();
  await flushPromises();
  expect([...document.querySelectorAll<HTMLSelectElement>("[role=dialog] select")][0]!.value).toBe("Planned");
});
