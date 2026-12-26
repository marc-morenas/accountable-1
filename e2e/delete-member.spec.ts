import { enter, expect, panel, test } from "./fixtures";

test("hand over a member's work, and keep what they logged", async ({ page }) => {
  await enter(page, "Marc", "/people");
  await page.getByRole("link", { name: "Pau", exact: true }).click();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("Who takes over their 3 projects, 4 chores and 2 open follow-ups?");
  await dialog.getByRole("button", { name: "Delete" }).click();
  await expect(dialog).toContainText("Choose who takes over");
  await dialog.getByRole("combobox").selectOption({ label: "Nina" });
  await dialog.getByRole("button", { name: "Delete" }).click();
  await expect(page).toHaveURL(/\/people$/);
  await expect(page.getByRole("link", { name: "Pau", exact: true })).toHaveCount(0);

  await page.goto("/people");
  await page.getByRole("link", { name: "Nina", exact: true }).click();
  await expect(panel(page, "Projects they own")).toContainText("Bike shed");
  await expect(panel(page, "Chores")).toContainText("Walk the dog");
  await expect(panel(page, "Open follow-ups")).toContainText("Buy masking tape");

  await page.goto("/chores/4");
  await expect(panel(page, "History")).toContainText("Former member");
  await page.goto("/projects/15");
  await expect(panel(page, "Timeline")).toContainText("Former member");
});

test("deleting yourself goes back to choosing who you are", async ({ page }) => {
  await enter(page, "Nina", "/people/4");
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await page.getByRole("dialog").getByRole("combobox").selectOption({ label: "Laura" });
  await page.getByRole("dialog").getByRole("button", { name: "Delete" }).click();
  await expect(page.getByRole("heading", { name: "Who's using Accountable?" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Nina" })).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole("heading", { name: "Who's using Accountable?" })).toBeVisible();
});
