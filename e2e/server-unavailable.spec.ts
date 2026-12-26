import { enter, expect, names, test, toast } from "./fixtures";

test.use({ allowed: async ({}, use) => use([/ERR_FAILED/]) });

test("a failed load shows an error with Retry, which then works", async ({ page }) => {
  await enter(page, "Marc");
  await page.route("**/api/providers", (route) => route.abort());
  await page.goto("/providers");
  await expect(page.getByRole("alert")).toBeVisible();
  await page.unroute("**/api/providers");
  await page.getByRole("button", { name: "Retry" }).click();
  await expect(names(page)).toHaveCount(10);
  await expect(page.getByRole("alert")).toHaveCount(0);
});

test("a tick that can't be saved goes back, with an error", async ({ page }) => {
  await enter(page, "Marc");
  await page.route("**/tick", (route) => route.abort());
  await page.getByRole("button", { name: "Tick Water the plants" }).click();
  await toast(page, /reach/i);
  await expect(page.getByRole("button", { name: "Tick Water the plants" })).toBeVisible();
});
