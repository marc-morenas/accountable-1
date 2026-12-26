import { flushPromises } from "@vue/test-utils";
import { beforeEach, expect, test } from "vitest";
import type { MyDay } from "@/api/types";
import { LAURA, MARC, button, click, fakeApi, mountPage, page, refuse } from "@/test/helpers";
import MyDayPage from "./MyDayPage.vue";
import { Toaster } from "vue-sonner";
import { h } from "vue";

const bins = {
  kind: "chore", chore_id: 7, name: "Take the bins out", repeat: "daily", weekdays: null, month_day: null,
  assignee: MARC, due_date: "2026-12-17", days_overdue: 3, overdue_count: 3, due_today: true,
} as const;
const quote = {
  kind: "follow_up", activity_id: 9, description: "Chase the quote",
  about: { type: "project", id: 4, name: "New boiler" }, for: MARC, due_date: "2026-12-20", days_overdue: 0,
} as const;

let day: MyDay;
beforeEach(() => {
  day = {
    member: MARC,
    today: "2026-12-20",
    counts: { overdue: 1, due_today: 2, done_today: 0, to_do: 2, coming_up: 1 },
    overdue: [bins],
    today_items: [quote],
    coming_up: [{ date: "2026-12-21", items: [{ ...bins, due_date: "2026-12-21" }] }],
    done_today: [],
  };
});

const Page = { render: () => [h(MyDayPage), h(Toaster)] };
const section = (name: string) =>
  [...document.querySelectorAll("section")].find((s) => s.querySelector("h2")?.textContent?.includes(name));

const doneBins = (day: MyDay): MyDay => ({
  ...day,
  overdue: [],
  done_today: [{ kind: "chore", chore_id: 7, name: bins.name, done_at: "2026-12-20T14:00:00", completion_ids: [1, 2, 3] }],
});

test("shows one row per chore with how it repeats and how overdue it is", async () => {
  fakeApi({ "GET /my-day": () => day });
  await mountPage(Page);
  expect(page()).toContain("Marc's day");
  expect(page()).toContain("Sunday, 20 December");
  const row = section("Overdue")!.textContent!;
  expect(row).toContain("Take the bins out");
  expect(row).toContain("Every day");
  expect(row).toContain("3 days overdue");
  expect(row).toContain("3 missed");
  expect(section("Today")!.textContent).toContain("New boiler");
  expect(section("Coming up")!.querySelector("button")).toBeNull();
});

test("a ticked row moves to Done today straight away", async () => {
  let answer!: (value: unknown) => void;
  fakeApi({ "GET /my-day": () => day, "POST /chores/7/tick": () => new Promise((resolve) => (answer = resolve)) });
  await mountPage(Page);
  await click(button("Tick Take the bins out"));
  // The server hasn't answered yet
  expect(section("Overdue")).toBeUndefined();
  expect(section("Done today")!.textContent).toContain("Take the bins out");
  day = doneBins(day);
  answer({ completions: [{ id: 1 }, { id: 2 }, { id: 3 }] });
  await flushPromises();
  expect(section("Done today")!.textContent).toContain("Take the bins out");
  expect(page()).toContain("Done");
});

test("Undo in the toast removes every completion that tick made", async () => {
  const before = day;
  const api = fakeApi({
    "GET /my-day": () => day,
    "POST /chores/7/tick": () => {
      day = doneBins(day);
      return { completions: [{ id: 1 }, { id: 2 }, { id: 3 }] };
    },
    "DELETE /chore-completions/1": () => new Response(null, { status: 204 }),
    "DELETE /chore-completions/2": () => new Response(null, { status: 204 }),
    "DELETE /chore-completions/3": () => {
      day = before;
      return new Response(null, { status: 204 });
    },
  });
  await mountPage(Page);
  await click(button("Tick Take the bins out"));
  await flushPromises();
  await click(button("Undo"));
  await flushPromises();
  expect(api.changes().map((c) => c.path)).toEqual([
    "/chores/7/tick", "/chore-completions/1", "/chore-completions/2", "/chore-completions/3",
  ]);
  expect(section("Overdue")!.textContent).toContain("Take the bins out");
  expect(section("Done today")).toBeUndefined();
});

test("a row comes back if the save fails", async () => {
  fakeApi({ "GET /my-day": () => day, "POST /chores/7/tick": () => refuse(500, "Something went wrong.") });
  await mountPage(Page);
  await click(button("Tick Take the bins out"));
  await flushPromises();
  expect(section("Overdue")!.textContent).toContain("Take the bins out");
  expect(section("Done today")).toBeUndefined();
  expect(page()).toContain("Something went wrong.");
});

test("a follow-up can be ticked and undone from Done today", async () => {
  const before = day;
  const api = fakeApi({
    "GET /my-day": () => day,
    "POST /activities/9/done": ({ body }: { body: unknown }) => {
      const done = (body as { done: boolean }).done;
      day = done ? { ...before, today_items: [], done_today: [{ ...quote, done_at: "2026-12-20T14:00:00" }] } : before;
      return {};
    },
  });
  await mountPage(Page);
  await click(button("Tick Chase the quote"));
  await flushPromises();
  await click(button("Undo Chase the quote"));
  await flushPromises();
  expect(api.changes().map((c) => c.body)).toEqual([{ done: true }, { done: false }]);
  expect(section("Today")!.textContent).toContain("Chase the quote");
});

test("a clear day says so, with what's coming up", async () => {
  day = { ...day, overdue: [], today_items: [], counts: { ...day.counts, overdue: 0, due_today: 0, to_do: 0 } };
  fakeApi({ "GET /my-day": () => day });
  await mountPage(Page);
  expect(page()).toContain("Nothing due today");
  expect(page()).toContain("1 item coming up");
});

test("a failed load offers Retry", async () => {
  const api = fakeApi({ "GET /my-day": () => refuse(500, "Something went wrong.") });
  await mountPage(Page);
  expect(page()).toContain("Something went wrong.");
  api.set("GET /my-day", { ...day, member: LAURA });
  await click(button("Retry"));
  await flushPromises();
  expect(page()).toContain("Laura's day");
});
