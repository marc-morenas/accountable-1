import { choose, enter, expect, panel, save, test, tile } from "./fixtures";

test("the figures follow the data", async ({ page }) => {
  await enter(page, "Marc", "/dashboard");
  await expect(tile(page, "Late projects")).toHaveText("2");
  await expect(tile(page, "Projects on time")).toHaveText("11");
  await expect(page.getByText("of 14 open, 1 with no date")).toBeVisible();
  const overdue = Number(await tile(page, "Overdue chores").textContent());

  // Tick an overdue chore here
  await page.getByRole("button", { name: "Tick Water the plants" }).click();
  await expect(tile(page, "Overdue chores")).toHaveText(String(overdue - 1));
  await expect(panel(page, "Chores due")).not.toContainText("Water the plants");

  // Finish a late project
  const december = page.getByRole("row", { name: /^Dec 2026/ });
  await expect(december).toContainText("Dec 2026100");
  await page.goto("/projects/12");
  await page.getByRole("button", { name: "Edit", exact: true }).click();
  await page.getByLabel("Stage", { exact: true }).selectOption("Done");
  await expect(page.getByLabel("Finish date")).toHaveValue("2026-12-20");
  await save(page);

  // Add a follow-up
  await page.getByRole("button", { name: "Log activity" }).click();
  await page.getByLabel("Description").fill("Pay the last invoice");
  await page.getByLabel("Follow-up date").fill("2026-12-22");
  await choose(page, "Follow-up for", "Nina");
  await save(page);

  await page.goto("/dashboard");
  await expect(tile(page, "Late projects")).toHaveText("1");
  await expect(page.getByText("of 13 open, 1 with no date")).toBeVisible();
  await expect(panel(page, "Projects due")).not.toContainText("Rewire upstairs");
  await expect(page.getByRole("row", { name: "Done 7" })).toBeAttached();
  await expect(december).toContainText("Dec 2026110");
  await expect(panel(page, "Follow-ups")).toContainText(/Pay the last invoice.*Nina.*Rewire upstairs.*In 2 days/s);

  // The follow-up can be ticked here too, and brought back
  await page.getByRole("button", { name: "Tick Pay the last invoice" }).click();
  await expect(panel(page, "Follow-ups")).not.toContainText("Pay the last invoice");
  await page.locator("[data-sonner-toast]").getByRole("button", { name: "Undo" }).first().click();
  await expect(panel(page, "Follow-ups")).toContainText("Pay the last invoice");
});

test("no money on the dashboard", async ({ page }) => {
  const answer = page.waitForResponse("**/api/dashboard");
  await enter(page, "Marc", "/dashboard");
  await expect(panel(page, "Projects finished")).toBeVisible();
  await expect(page.locator("main svg text").first()).toBeAttached();
  await expect(page.locator("main")).not.toContainText(/€|\bbudget|\bcost\b|\bspent/i);
  expect(await (await answer).text()).not.toMatch(/cents|budget"|cost"/);
});

test("rows link to their records", async ({ page }) => {
  await enter(page, "Marc", "/dashboard");
  await panel(page, "Projects due").getByRole("link", { name: "Gutter cleaning" }).click();
  await expect(page).toHaveURL(/\/projects\/8$/);
  await page.goBack();
  await panel(page, "Chores due").getByRole("link", { name: "Water the plants" }).click();
  await expect(page).toHaveURL(/\/chores\/5$/);
});
