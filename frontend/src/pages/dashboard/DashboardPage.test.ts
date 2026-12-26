import { flushPromises } from "@vue/test-utils";
import { expect, test } from "vitest";
import { h } from "vue";
import { Toaster } from "vue-sonner";
import type { Dashboard } from "@/api/types";
import { LAURA, MARC, button, click, fakeApi, mountPage, page } from "@/test/helpers";
import DashboardPage from "./DashboardPage.vue";

const months = ["01", "02", "03", "04", "05", "06", "07", "08", "09", "10", "11", "12"].map((month) => ({
  month: `2026-${month}`, on_time: 0, late: 0, no_target: 0,
}));
const daily = { repeat: "daily" as const, weekdays: null, month_day: null };

const full: Dashboard = {
  today: "2026-12-20",
  tiles: {
    chores_due_today: 3, overdue_chores: 2, oldest_overdue_days: 5,
    projects_on_time: 11, open_projects: 14, projects_without_date: 1, late_projects: 2,
  },
  chores_due: [
    { chore_id: 7, name: "Tidy the bedroom", assignee: LAURA, ...daily, due_date: "2026-12-15", days_overdue: 5, overdue_count: 3, due_today: true },
    { chore_id: 8, name: "Feed the cat", assignee: MARC, ...daily, due_date: "2026-12-20", days_overdue: 0, overdue_count: 0, due_today: true },
  ],
  late_projects: [
    { id: 3, name: "Gutter cleaning", owner: MARC, provider_name: "Roofs & Co", stage: "Planned", target_date: "2026-12-10", days_left: -10 },
  ],
  upcoming_projects: [
    { id: 4, name: "Living room paint", owner: LAURA, provider_name: null, stage: "In progress", target_date: "2027-01-03", days_left: 14 },
  ],
  chores_this_week: [
    { member: MARC, on_time: 9, late: 2, overdue: 1 },
    { member: LAURA, on_time: 11, late: 1, overdue: 0 },
  ],
  projects_by_stage: [
    { stage: "Idea", count: 4 }, { stage: "Quoted", count: 3 }, { stage: "Planned", count: 3 },
    { stage: "In progress", count: 4 }, { stage: "Done", count: 6 },
  ],
  follow_ups: [
    { activity_id: 21, description: "Chase tile samples", due_date: "2026-12-19", days_overdue: 1, for: LAURA, about: { type: "project", id: 9, name: "Bathroom tiles" } },
  ],
  projects_finished: months.map((m) => (m.month === "2026-05" ? { ...m, on_time: 2, late: 1 } : m)),
  recent: [
    { kind: "chore", text: "Ticked Feed the cat", about: { type: "chore", id: 8, name: "Feed the cat" }, by: null, at: "2026-12-20T09:05:00" },
    { kind: "call", text: "Called about sockets", about: { type: "project", id: 5, name: "Rewire upstairs" }, by: MARC, at: "2026-12-19T10:00:00" },
  ],
};

const empty: Dashboard = {
  today: "2026-12-20",
  tiles: {
    chores_due_today: 0, overdue_chores: 0, oldest_overdue_days: 0,
    projects_on_time: 0, open_projects: 0, projects_without_date: 0, late_projects: 0,
  },
  chores_due: [], late_projects: [], upcoming_projects: [],
  chores_this_week: [{ member: MARC, on_time: 0, late: 0, overdue: 0 }],
  projects_by_stage: full.projects_by_stage.map(({ stage }) => ({ stage, count: 0 })),
  follow_ups: [], projects_finished: months, recent: [],
};

const Page = { render: () => [h(DashboardPage), h(Toaster)] };
const text = (element: Element) => element.textContent!.replace(/\s+/g, " ").trim();
const block = (title: string) => {
  const heading = [...document.querySelectorAll("h2")].find((h2) => h2.textContent?.trim() === title);
  if (!heading) throw new Error(`No block called ${title}`);
  return text(heading.closest("section")!);
};
const tile = (name: string) => text([...document.querySelectorAll("dt")].find((dt) => dt.textContent === name)!.parentElement!);
/** The rows of the table behind a chart. */
const table = (caption: string) => {
  const found = [...document.querySelectorAll("table")].find((t) => t.caption?.textContent === caption)!;
  return [...found.querySelectorAll("tbody tr")].map((row) => [...row.children].map(text));
};

async function show(data: Dashboard) {
  const api = fakeApi({ "GET /dashboard": () => data });
  await mountPage(Page);
  await flushPromises();
  return api;
}

test("four key figures", async () => {
  await show(full);
  expect(tile("Chores due today")).toContain("3");
  expect(tile("Overdue chores")).toBe("Overdue chores2Oldest is 5 days overdue");
  expect(tile("Projects on time")).toBe("Projects on time11of 14 open, 1 with no date");
  expect(tile("Late projects")).toContain("2");
});

test("chores due, with who, how it repeats and how overdue", async () => {
  await show(full);
  expect(block("Chores due")).toMatch(/Overdue.*Tidy the bedroom.*Laura · Every day.*5 days overdue.*Today.*Feed the cat.*Marc · Every day.*Today/);
});

test("projects due: the split, then late ones, then the next 30 days", async () => {
  await show(full);
  expect(document.querySelector("[aria-label='11 on time, 2 late, 1 with no date']")).not.toBeNull();
  expect(block("Projects due")).toMatch(/Gutter cleaning.*Marc · Roofs & Co.*Planned.*10 days late.*10 Dec 2026.*Living room paint.*In progress.*In 14 days.*3 Jan 2027/);
});

test("the figures behind each chart", async () => {
  await show(full);
  expect(table("Chores this week")).toEqual([["Marc", "9", "2", "1"], ["Laura", "11", "1", "0"]]);
  expect(block("Chores this week")).toContain("20 of 24 done on time");
  expect(table("Projects by stage")[4]).toEqual(["Done", "6"]);
  expect(table("Projects finished")).toHaveLength(12);
  expect(table("Projects finished")[4]).toEqual(["May 2026", "2", "1", "0"]);
  expect(document.querySelectorAll("svg text").length).toBeGreaterThan(0);
});

test("follow-ups and recent activity", async () => {
  await show(full);
  expect(block("Follow-ups")).toMatch(/Chase tile samples.*Laura · Bathroom tiles.*1 day overdue/);
  expect(block("Recent activity")).toMatch(/Ticked Feed the cat.*Former member · Today, 09:05.*Called about sockets.*Marc/);
});

test("tick a chore and a follow-up from the dashboard", async () => {
  let data = full;
  const api = fakeApi({
    "GET /dashboard": () => data,
    "POST /chores/7/tick": () => ((data = { ...full, chores_due: full.chores_due.slice(1) }), { completions: [{ id: 1 }] }),
    "POST /activities/21/done": () => ((data = { ...data, follow_ups: [] }), {}),
  });
  await mountPage(Page);
  await click(button("Tick Tidy the bedroom"));
  await flushPromises();
  expect(block("Chores due")).not.toContain("Tidy the bedroom");
  await click(button("Tick Chase tile samples"));
  await flushPromises();
  expect(api.changes().map((call) => call.path)).toEqual(["/chores/7/tick", "/activities/21/done"]);
  expect(page()).toContain("Done");
});

test("every block says so when it has nothing", async () => {
  await show(empty);
  expect(tile("Overdue chores")).toBe("Overdue chores0Nothing overdue");
  expect(block("Chores due")).toContain("No chores due");
  expect(block("Projects due")).toContain("No open projects");
  expect(block("Chores this week")).toContain("No chores due yet this week");
  expect(block("Projects by stage")).toContain("No projects yet");
  expect(block("Follow-ups")).toContain("No follow-ups in the next 7 days");
  expect(block("Projects finished")).toContain("No projects finished in the last 12 months");
  expect(block("Recent activity")).toContain("Nothing logged yet");
});

test("no money anywhere, in figures, charts or tables", async () => {
  await show(full);
  expect(document.body.innerHTML).not.toMatch(/€|budget|cost|spent/i);
});
