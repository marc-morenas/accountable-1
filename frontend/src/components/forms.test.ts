import { flushPromises } from "@vue/test-utils";
import { beforeEach, expect, test, vi } from "vitest";
import type { Chore, Person, Project } from "@/api/types";
import ChoreForm from "@/pages/chores/ChoreForm.vue";
import PersonForm from "@/pages/people/PersonForm.vue";
import ProjectForm from "@/pages/projects/ProjectForm.vue";
import ProviderForm from "@/pages/providers/ProviderForm.vue";
import { LAURA, MARC, NOW, button, click, control, fakeApi, mountPage, page, refuse, type } from "@/test/helpers";
import ActivityForm from "./ActivityForm.vue";
import DeleteDialog from "./DeleteDialog.vue";
import { memberId } from "@/member/currentMember";
import { serverNow } from "@/api/now";

const contact = (id: number, name: string, provider_id: number | null) => ({ id, name, type: "contact", provider_id }) as Person;
const lists = {
  "GET /providers": [{ id: 1, name: "Aigua Plumbing" }, { id: 2, name: "Volt Electric" }],
  "GET /people": [MARC, LAURA, contact(10, "Jordi", 1), contact(11, "Pere", 2)].map((p) => ({ type: "member", ...p })),
};

beforeEach(() => {
  serverNow.value = NOW;
});

/** Opens a search box and returns the names it offers. */
async function choices(label: string): Promise<string[]> {
  const input = control(label) as HTMLInputElement;
  input.focus();
  input.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
  await flushPromises();
  await vi.waitFor(() => expect(document.querySelector("[role=option]")).not.toBeNull());
  return [...document.querySelectorAll("[role=option]")].map((o) => o.textContent!.trim());
}

async function choose(label: string, name: string) {
  await choices(label);
  const option = [...document.querySelectorAll<HTMLElement>("[role=option]")].find((o) => o.textContent!.trim() === name)!;
  option.dispatchEvent(new PointerEvent("pointerup", { bubbles: true }));
  option.click();
  await flushPromises();
}

const errorOf = (label: string) => document.getElementById(control(label).getAttribute("aria-describedby") ?? "")?.textContent;

test("messages appear by the field, and go once it's fixed", async () => {
  const api = fakeApi({ "POST /providers": { id: 5 } });
  await mountPage(ProviderForm);
  await click(button("Save"));
  expect(errorOf("Name")).toBe("Enter a name");
  expect(control("Name").getAttribute("aria-invalid")).toBe("true");
  expect(api.changes()).toEqual([]);
  await type("Name", "Volt");
  expect(control("Name").getAttribute("aria-invalid")).toBeNull();
  await type("Website", "not a site");
  await click(button("Save"));
  expect(errorOf("Website")).toContain("example.com");
  await type("Website", "volt.example");
  await click(button("Save"));
  expect(api.changes()[0]!.body).toMatchObject({ name: "Volt", website: "https://volt.example", phone: null });
});

test("typed values are kept if a save fails", async () => {
  fakeApi({ "POST /providers": () => refuse(500, "Something went wrong.") });
  const closed = vi.fn();
  await mountPage(ProviderForm, { props: { onClose: closed } });
  await type("Name", "Volt");
  await click(button("Save"));
  await flushPromises();
  expect((control("Name") as HTMLInputElement).value).toBe("Volt");
  expect(closed).not.toHaveBeenCalled();
});

test("saving closes the form and hands back the record", async () => {
  fakeApi({ "POST /providers": { id: 5, name: "Volt" } });
  const [saved, closed] = [vi.fn(), vi.fn()];
  await mountPage(ProviderForm, { props: { onSaved: saved, onClose: closed } });
  await type("Name", "Volt");
  await click(button("Save"));
  await flushPromises();
  expect(saved).toHaveBeenCalledWith({ id: 5, name: "Volt" });
  expect(closed).toHaveBeenCalled();
});

test("the contact list follows the provider", async () => {
  const api = fakeApi({ ...lists, "POST /projects": { id: 5 } });
  await mountPage(ProjectForm);
  expect(await choices("Main contact")).toEqual(["None", "Jordi", "Pere"]);
  await choose("Main contact", "Jordi");
  await choose("Provider", "Volt Electric");
  // Jordi doesn't work there
  expect((control("Main contact") as HTMLInputElement).value).toBe("");
  expect(await choices("Main contact")).toEqual(["None", "Pere"]);
  await type("Name", "Rewire");
  await type("Budget", "1,250.50");
  await click(button("Save"));
  expect(api.changes()[0]!.body).toMatchObject({
    name: "Rewire", owner_id: 1, provider_id: 2, contact_id: null, stage: "Idea",
    budget_cents: 125050, actual_cost_cents: 0, target_date: null, finish_date: null,
  });
});

test("money needs a number with up to 2 decimals", async () => {
  fakeApi(lists);
  await mountPage(ProjectForm);
  await type("Name", "Shed");
  await click(button("Save"));
  expect(errorOf("Budget")).toBe("Enter an amount in euros, such as 1250 or 1250.50");
  await type("Budget", "12.345");
  expect(errorOf("Budget")).toBe("Enter an amount in euros, such as 1250 or 1250.50");
});

test("only a Done project has a finish date, today unless it's changed", async () => {
  const api = fakeApi({ ...lists, "PATCH /projects/3": { id: 3 } });
  const project = {
    id: 3, name: "Shed", owner_id: 2, provider_id: null, contact_id: null, stage: "Planned", budget_cents: 5000,
    actual_cost_cents: 0, target_date: "2026-12-01", finish_date: null, notes: null,
  } as Project;
  await mountPage(ProjectForm, { props: { project } });
  expect(page()).not.toContain("Finish date");
  await type("Stage", "Done");
  expect((control("Finish date") as HTMLInputElement).value).toBe("2026-12-20");
  await type("Finish date", "2026-12-21");
  await click(button("Save"));
  expect(errorOf("Finish date")).toBe("This can't be in the future");
  await type("Finish date", "2026-12-18");
  await click(button("Save"));
  expect(api.changes()[0]!.body).toMatchObject({ stage: "Done", finish_date: "2026-12-18", target_date: "2026-12-01" });
});

test("weekday and month-day fields follow the repeat", async () => {
  const api = fakeApi({ ...lists, "POST /chores": { id: 5 } });
  await mountPage(ChoreForm);
  await type("Name", "Bins");
  expect(page()).not.toContain("Day of the month");
  await type("Repeats", "monthly");
  await type("Day of the month", "31");
  expect(page()).toContain("last day");
  await type("Repeats", "weekly");
  expect(page()).not.toContain("Day of the month");
  await click(button("Save"));
  expect(page()).toContain("Choose at least one day");
  await click(button("Thursday"));
  await click(button("Monday"));
  await click(button("Save"));
  expect(api.changes()[0]!.body).toEqual({
    name: "Bins", assignee_id: 1, repeat: "weekly", weekdays: [0, 3], month_day: null, start_date: "2026-12-20", notes: null,
  });
});

test("an existing chore only sends its schedule as it was", async () => {
  const api = fakeApi({ ...lists, "PATCH /chores/7": { id: 7 } });
  const chore = {
    id: 7, name: "Bins", assignee_id: 2, repeat: "weekly", weekdays: [1], month_day: null, start_date: "2026-11-01", notes: "x",
  } as Chore;
  await mountPage(ChoreForm, { props: { chore } });
  await type("Name", "Take the bins out");
  await click(button("Save"));
  expect(api.changes()[0]!.body).toMatchObject({ name: "Take the bins out", weekdays: [1], start_date: "2026-11-01" });
});

test("job title and provider are only for contacts, and the type is fixed once added", async () => {
  const api = fakeApi({ ...lists, "POST /people": { id: 5 } });
  const form = await mountPage(PersonForm);
  expect(page()).toContain("Job title");
  await type("Type", "member");
  expect(page()).not.toContain("Job title");
  await type("Name", "Iris");
  await click(button("Save"));
  expect(api.changes()[0]!.body).toMatchObject({ type: "member", job_title: null, provider_id: null });
  form.unmount();
  await mountPage(PersonForm, { props: { person: contact(10, "Jordi", 1) } });
  expect(page()).not.toContain("Household member");
});

test("a follow-up is for the current member unless changed", async () => {
  const api = fakeApi({ ...lists, "POST /activities": { id: 5 } });
  await mountPage(ActivityForm, { props: { subject: { project_id: 3 } } });
  await type("Description", "Called Jordi");
  expect(page()).not.toContain("Follow-up for");
  await type("Follow-up date", "2026-12-24");
  await click(button("Save"));
  expect(api.changes()[0]!.body).toEqual({
    kind: "note", project_id: 3, description: "Called Jordi", occurred_at: "2026-12-20T14:00", follow_up_date: "2026-12-24", follow_up_for_id: 1,
  });
});

test("deleting a member asks who takes over", async () => {
  const api = fakeApi({
    ...lists,
    "GET /people/1/delete-impact": { type: "member", projects: 2, chores: 5, follow_ups: 1, activities: 0, last_member: false },
    "DELETE /people/1": () => new Response(null, { status: 204 }),
  });
  const deleted = vi.fn();
  await mountPage(DeleteDialog, { props: { resource: "people", record: MARC, onDeleted: deleted } });
  expect(page()).toContain("Delete Marc?");
  expect(page()).toContain("2 projects, 5 chores and 1 open follow-up");
  await click(button("Delete"));
  expect(api.changes()).toEqual([]);
  expect(page()).toContain("Choose who takes over");
  await type("Who takes over", "2");
  await click(button("Delete"));
  await flushPromises();
  expect(api.changes()[0]!.body).toEqual({ reassign_to: 2 });
  expect(deleted).toHaveBeenCalled();
  // Marc was using this browser
  expect(memberId.value).toBeNull();
});

test("the last member can't be deleted", async () => {
  fakeApi({ "GET /people/1/delete-impact": { type: "member", projects: 0, chores: 0, follow_ups: 0, activities: 0, last_member: true } });
  await mountPage(DeleteDialog, { props: { resource: "people", record: MARC } });
  expect(page()).toContain("The last household member can't be deleted.");
  expect(() => button("Delete")).toThrow();
});
