import { enter, expect, panel, test, watchConsole } from "./fixtures";

test("two browsers, each with its own member, see each other's changes after a refresh", async ({ page, browser }) => {
  const other = await browser.newContext();
  const problems = watchConsole(other);
  const laura = await other.newPage();
  await enter(page, "Marc", "/chores/5");
  await enter(laura, "Laura", "/projects/8");

  await page.getByRole("button", { name: /^Tick Water the plants/ }).click();
  await expect(panel(page, "To do")).toContainText("Nothing to tick");
  await laura.getByRole("button", { name: "Edit", exact: true }).click();
  await laura.getByLabel("Stage", { exact: true }).selectOption("In progress");
  await laura.getByRole("button", { name: "Save" }).click();
  await expect(panel(laura, "Timeline")).toContainText("Moved from Planned to In progress by Laura");

  await laura.goto("/chores/5");
  await expect(panel(laura, "History").getByRole("row").nth(1)).toContainText(/Today, 14:00.*Marc/s);
  await page.goto("/projects/8");
  await expect(panel(page, "Timeline")).toContainText("Moved from Planned to In progress by Laura");
  // Each is still themselves
  await expect(page.getByRole("button", { name: "Switch" }).locator("..")).toContainText("Marc");
  await expect(laura.getByRole("button", { name: "Switch" }).locator("..")).toContainText("Laura");
  await other.close();
  expect(problems).toEqual([]);
});
