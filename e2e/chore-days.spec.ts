import { setNow } from "./app";
import { enter, expect, panel, test } from "./fixtures";

test("a daily chore over several days", async ({ page }) => {
  await enter(page, "Laura");
  await page.getByRole("button", { name: "Tick Wash the dishes" }).click();
  await expect(panel(page, "Done today")).toContainText("Wash the dishes");

  // Three days on, without a tick on the 21st and 22nd
  setNow("2026-12-23T08:30:00");
  await page.reload();
  await expect(page.getByText("Wednesday, 23 December").first()).toBeVisible();
  const row = panel(page, "Overdue").getByRole("listitem").filter({ hasText: "Wash the dishes" });
  await expect(row).toContainText("2 missed");
  await expect(row).toContainText("2 days overdue");
  await expect(panel(page, "Coming up")).toContainText("Wash the dishes");

  // One day from the chore's own page
  await row.getByRole("link").click();
  await page.getByRole("button", { name: "Tick Wash the dishes for Monday, 21 December" }).click();
  await expect(panel(page, "To do").getByRole("listitem")).toHaveCount(2);
  const history = panel(page, "History").getByRole("row");
  await expect(history.nth(1)).toContainText(/21 Dec 2026\s*Today, 08:30\s*Late.*Laura/s);
  await expect(history.nth(2)).toContainText(/20 Dec 2026\s*3 days ago\s*On time.*Laura/s);

  // Someone else ticks the rest from the dashboard
  await page.getByRole("button", { name: "Switch" }).click();
  await page.getByRole("button", { name: "Pau" }).click();
  await page.goto("/dashboard");
  await page.getByRole("button", { name: "Tick Wash the dishes" }).click();
  await expect(panel(page, "Chores due")).not.toContainText("Wash the dishes");
  await page.goto("/chores/1");
  await expect(panel(page, "To do")).toContainText("Next due Thursday, 24 December");
  await expect(history.nth(1)).toContainText(/23 Dec 2026.*On time.*Pau/s);
  await expect(history.nth(2)).toContainText(/22 Dec 2026.*Late.*Pau/s);

  // And undo from the history
  await history.nth(2).getByRole("button", { name: "Undo" }).click();
  await expect(panel(page, "To do")).toContainText("Tuesday, 22 December");
});
