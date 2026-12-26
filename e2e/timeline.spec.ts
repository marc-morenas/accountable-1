import { choose, enter, expect, panel, save, test } from "./fixtures";

test("log a call with a follow-up, see it everywhere, and mark it done", async ({ page }) => {
  await enter(page, "Marc", "/people");
  await page.getByRole("link", { name: "Anna Ferrer" }).click();
  await page.getByRole("button", { name: "Log activity" }).click();
  await page.getByLabel("Kind").selectOption("call");
  await page.getByLabel("Description").fill("Ask Anna about the thermostat");
  await page.getByLabel("Follow-up date").fill("2026-12-20");
  await choose(page, "Follow-up for", "Laura");
  await save(page);
  const timeline = panel(page, "Timeline");
  await expect(timeline.getByRole("listitem").first()).toContainText(/Ask Anna about the thermostat.*Marc · Today, 14:00.*Follow-up for Laura · Today/s);

  await page.goto("/dashboard");
  await expect(panel(page, "Follow-ups")).toContainText("Ask Anna about the thermostat");
  await expect(panel(page, "Recent activity").getByRole("listitem").first()).toContainText("Ask Anna about the thermostat");

  await page.getByRole("button", { name: "Switch" }).click();
  await page.getByRole("button", { name: "Laura" }).click();
  await page.getByRole("button", { name: "Tick Ask Anna about the thermostat" }).click();
  await expect(panel(page, "Done today")).toContainText("Ask Anna about the thermostat");
  await page.goto("/dashboard");
  await expect(panel(page, "Chores due")).toBeVisible();
  await expect(panel(page, "Follow-ups")).not.toContainText("Ask Anna about the thermostat");
  await page.goto("/people/8");
  await expect(timeline.getByRole("listitem").first()).toContainText("Done");
});

test("edit and delete an entry, on a project", async ({ page }) => {
  await enter(page, "Marc", "/projects/8");
  await page.getByRole("button", { name: "Log activity" }).click();
  await page.getByLabel("Description").fill("Roof is dry");
  await save(page);
  const entry = panel(page, "Timeline").getByRole("listitem").first();
  await entry.hover();
  await entry.getByRole("button", { name: "Edit Roof is dry" }).click();
  await page.getByLabel("Description").fill("Roof is dry now");
  await save(page);
  await page.reload();
  await expect(entry).toContainText("Roof is dry now");
  await entry.hover();
  await entry.getByRole("button", { name: "Delete Roof is dry now" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete" }).click();
  await expect(page.getByText("Roof is dry now")).toHaveCount(0);
  // Stage changes can go, but not be changed
  await expect(page.getByText("Moved from Quoted to Planned by").first()).toBeVisible();
  await expect(page.getByRole("button", { name: /^Edit Moved/ })).toHaveCount(0);
});
