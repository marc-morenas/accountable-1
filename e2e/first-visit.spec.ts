import { expect, open, test } from "./fixtures";

test("pick a member, land on My day, and open all seven sections", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Who's using Accountable?" })).toBeVisible();
  for (const name of ["Marc", "Laura", "Pau", "Nina"]) await expect(page.getByRole("button", { name })).toBeVisible();
  await page.getByRole("button", { name: "Laura" }).click();
  await expect(page.getByRole("heading", { name: "Laura's day" })).toBeVisible();
  await expect(page.getByText("Sunday, 20 December").first()).toBeVisible();

  const sections = {
    Dashboard: "Chores this week",
    Chores: "Wash the dishes",
    Projects: "Kitchen renovation",
    Pipeline: "Garden shed",
    Providers: "Aigua Plumbing",
    People: "Joana Costa",
    "My day": "Change the sheets",
  };
  for (const [section, text] of Object.entries(sections)) {
    await open(page, section);
    await expect(page.getByRole("heading", { name: section, level: 1 })).toBeVisible();
    await expect(page.locator("main").getByText(text).first()).toBeVisible();
  }

  // The choice is kept, and each address opens on its own
  await page.goto("/projects");
  await page.reload();
  await expect(page.getByRole("heading", { name: "Projects", level: 1 })).toBeVisible();
  await expect(page.locator("main")).toContainText("Laura");
  await page.getByRole("button", { name: "Switch" }).click();
  await page.getByRole("button", { name: "Nina" }).click();
  await expect(page.getByRole("heading", { name: "Nina's day" })).toBeVisible();
});

test("a link to a record that isn't there says so", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Marc" }).click();
  await page.goto("/nowhere");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/not found/i);
});
