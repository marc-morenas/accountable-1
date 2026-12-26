import type { Page } from "@playwright/test";
import { enter, expect, test, toast } from "./fixtures";

const column = (page: Page, stage: string) => page.locator(`[data-stage="${stage}"]`);
const card = (page: Page, name: string) => page.locator("[data-card]").filter({ has: page.getByRole("link", { name, exact: true }) });
const cards = (page: Page, stage: string) => column(page, stage).locator("[data-card] a");

/** Drags a card with the mouse, in small steps like a hand would. */
async function drag(page: Page, name: string, to: { x: number; y: number }) {
  const box = (await card(page, name).boundingBox())!;
  await page.mouse.move(box.x + 60, box.y + 45);
  await page.mouse.down();
  await page.mouse.move(box.x + 75, box.y + 55, { steps: 5 });
  await page.mouse.move(to.x, to.y, { steps: 20 });
  await page.mouse.move(to.x + 2, to.y + 2, { steps: 3 });
  await page.mouse.up();
}

/** A point over the upper part of a card, which puts the dragged card before it. */
async function above(page: Page, name: string) {
  const box = (await card(page, name).boundingBox())!;
  return { x: box.x + 80, y: box.y + 20 };
}

test.beforeEach(async ({ page }) => {
  await enter(page, "Marc", "/pipeline");
  await expect(cards(page, "Idea")).toHaveText(["Garden shed", "Loft insulation", "Kids' room shelves", "Repaint hallway"]);
});

test("drag to another column: totals change at once, and it stays after a refresh", async ({ page }) => {
  await expect(column(page, "Quoted")).toContainText("€9,850 · €0 spent");
  await expect(page.getByLabel("Open projects")).toContainText("€43,630");
  // Hold the answer back, to see the board before it
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route("**/move", async (route) => {
    await held;
    await route.continue();
  });
  await drag(page, "Garden shed", await above(page, "Bathroom tiles"));
  await expect(cards(page, "Quoted")).toHaveText(["New boiler", "Garden shed", "Bathroom tiles", "Fence repair"]);
  await expect(column(page, "Quoted")).toContainText("€12,350 · €0 spent");
  await expect(column(page, "Idea")).toContainText("€2,480 · €0 spent");
  const saved = page.waitForResponse("**/move");
  release();
  await saved;

  await page.reload();
  await expect(cards(page, "Quoted")).toHaveText(["New boiler", "Garden shed", "Bathroom tiles", "Fence repair"]);
  await expect(cards(page, "Idea")).toHaveText(["Loft insulation", "Kids' room shelves", "Repaint hallway"]);

  await card(page, "Garden shed").getByRole("link").click();
  await expect(page.getByText("Moved from Idea to Quoted by Marc")).toBeVisible();
});

test("drag within a column, by mouse", async ({ page }) => {
  const saved = page.waitForResponse("**/move");
  await drag(page, "Repaint hallway", await above(page, "Garden shed"));
  await expect(cards(page, "Idea")).toHaveText(["Repaint hallway", "Garden shed", "Loft insulation", "Kids' room shelves"]);
  await saved;
  await page.reload();
  await expect(cards(page, "Idea")).toHaveText(["Repaint hallway", "Garden shed", "Loft insulation", "Kids' room shelves"]);
});

test("a card dropped in Done shows today as its finish date", async ({ page }) => {
  await card(page, "Bike shed").scrollIntoViewIfNeeded();
  const saved = page.waitForResponse("**/move");
  await drag(page, "Rewire upstairs", await above(page, "Bike shed"));
  await expect(cards(page, "Done").first()).toHaveText("Rewire upstairs");
  await expect(card(page, "Rewire upstairs")).toContainText("20 Dec 2026");
  await saved;
  await page.reload();
  await expect(card(page, "Rewire upstairs")).toContainText("20 Dec 2026");
  await card(page, "Rewire upstairs").getByRole("link").click();
  await expect(page.getByText("Finished 6 days late")).toBeVisible();
});

test("move a card with the keyboard alone, across columns and within one", async ({ page }) => {
  await page.getByRole("button", { name: "Move Garden shed" }).focus();
  await page.keyboard.press("Space");
  await page.keyboard.press("ArrowRight");
  await expect(cards(page, "Quoted")).toHaveText(["Garden shed", "New boiler", "Bathroom tiles", "Fence repair"]);
  await page.keyboard.press("ArrowDown");
  const saved = page.waitForResponse("**/move");
  await page.keyboard.press("Space");
  await saved;
  await page.reload();
  await expect(cards(page, "Quoted")).toHaveText(["New boiler", "Garden shed", "Bathroom tiles", "Fence repair"]);

  await page.getByRole("button", { name: "Move Fence repair" }).focus();
  await page.keyboard.press("Space");
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("Escape");
  await expect(cards(page, "Quoted")).toHaveText(["New boiler", "Garden shed", "Bathroom tiles", "Fence repair"]);
});

test("add a project in a column", async ({ page }) => {
  await page.getByRole("button", { name: "Add project to Planned" }).click();
  await page.getByLabel("Name").fill("Paint the fence");
  await page.getByLabel("Budget").fill("150");
  await expect(page.getByLabel("Stage")).toHaveValue("Planned");
  await page.getByRole("button", { name: "Save" }).click();
  await toast(page, "Saved");
  await expect(cards(page, "Planned").last()).toHaveText("Paint the fence");
  await page.reload();
  await expect(cards(page, "Planned").last()).toHaveText("Paint the fence");
});

test.describe("when the save fails", () => {
  test.use({ allowed: async ({}, use) => use([/500 \(Internal Server Error\)/]) });

  test("the card goes back and an error shows", async ({ page }) => {
    await page.route("**/move", (route) => route.fulfill({ status: 500, json: { detail: "Something went wrong." } }));
    await drag(page, "Garden shed", await above(page, "Bathroom tiles"));
    await toast(page, "Something went wrong.");
    await expect(cards(page, "Idea").first()).toHaveText("Garden shed");
    await expect(cards(page, "Quoted")).toHaveText(["New boiler", "Bathroom tiles", "Fence repair"]);
    await expect(column(page, "Quoted")).toContainText("€9,850 · €0 spent");
  });
});
