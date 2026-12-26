import { enter, expect, panel, test, toast } from "./fixtures";

test("tick an overdue chore and a follow-up, refresh, and they're still done", async ({ page }) => {
  await enter(page, "Marc");
  await page.getByRole("button", { name: "Tick Water the plants" }).click();
  await expect(panel(page, "Done today")).toContainText("Water the plants");
  await toast(page, "Done");
  await page.getByRole("button", { name: "Tick Confirm the extra sockets" }).click();
  await expect(panel(page, "Done today")).toContainText("Confirm the extra sockets");
  await page.reload();
  await expect(panel(page, "Done today")).toContainText("Water the plants");
  await expect(panel(page, "Done today")).toContainText("Confirm the extra sockets");
  await expect(page.getByRole("button", { name: "Tick Water the plants" })).toHaveCount(0);
});

test("undo from the toast and from Done today", async ({ page }) => {
  await enter(page, "Marc");
  const badge = page.getByRole("link", { name: /^My day/ });
  await expect(badge).toContainText("5");
  await page.getByRole("button", { name: "Tick Water the plants" }).click();
  await expect(badge).toContainText("4");
  await page.locator("[data-sonner-toast]").getByRole("button", { name: "Undo" }).click();
  await expect(panel(page, "Overdue")).toContainText("Water the plants");
  await expect(badge).toContainText("5");

  await page.getByRole("button", { name: "Tick Cook Sunday lunch" }).click();
  await page.getByRole("button", { name: "Undo Cook Sunday lunch" }).click();
  await expect(panel(page, "Today")).toContainText("Cook Sunday lunch");
  await page.reload();
  await expect(panel(page, "Today")).toContainText("Cook Sunday lunch");
});

test("clearing the whole day says there's nothing due", async ({ page }) => {
  await enter(page, "Marc");
  const ticks = page.getByRole("button", { name: /^Tick / });
  for (let left = await ticks.count(); left > 0; left--) {
    await ticks.first().click();
    await expect(ticks).toHaveCount(left - 1);
  }
  await expect(page.getByText("Nothing due today")).toBeVisible();
  await page.reload();
  await expect(page.getByText("Nothing due today")).toBeVisible();
});

test("another member's items are never shown", async ({ page }) => {
  await enter(page, "Marc");
  await expect(page.locator("main")).not.toContainText("Wash the dishes");
  await page.getByRole("button", { name: "Switch" }).click();
  await page.getByRole("button", { name: "Laura" }).click();
  await expect(page.locator("main")).toContainText("Wash the dishes");
  await expect(page.locator("main")).not.toContainText("Water the plants");
});
