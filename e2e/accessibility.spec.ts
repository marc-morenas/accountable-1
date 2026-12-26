import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { enter, expect, names, panel, test } from "./fixtures";

async function check(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"]).analyze();
  expect(violations.map(({ id, nodes }) => `${page.url()} ${id}: ${nodes.slice(0, 3).map((node) => node.html.slice(0, 160)).join(" | ")}`)).toEqual([]);
}

const SCREENS = {
  "/": "Marc's day", "/dashboard": "Recent activity", "/chores": "Wash the dishes", "/chores/5": "History",
  "/projects": "Garden shed", "/projects/12": "Timeline", "/pipeline": "Garden shed", "/providers": "Volt Electric",
  "/providers/4": "Joana Costa", "/people": "Anna Ferrer", "/people/2": "Projects they own", "/nowhere": "not found",
};

test("no accessibility problems on any screen", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Marc" })).toBeVisible();
  await check(page);
  await enter(page, "Marc");
  for (const [path, text] of Object.entries(SCREENS)) {
    await page.goto(path);
    await expect(page.locator("main").getByText(text).first()).toBeVisible();
    await check(page);
  }
});

test("nor in the forms and the delete dialog", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await enter(page, "Marc");
  for (const [path, button] of [
    ["/projects", "Add project"], ["/people", "Add person"], ["/providers", "Add provider"], ["/chores", "Add chore"],
    ["/projects/12", "Log activity"], ["/people/2", "Delete"],
  ] as const) {
    await page.goto(path);
    await page.getByRole("button", { name: button, exact: true }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    if (button !== "Delete") await page.getByRole("button", { name: "Save" }).click();
    else await expect(page.getByRole("dialog").getByRole("combobox")).toBeVisible();
    await check(page);
  }
});

test("add a provider with the keyboard alone", async ({ page }) => {
  await enter(page, "Marc", "/providers");
  await page.getByRole("button", { name: "Add provider" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByLabel("Name")).toBeFocused();
  await page.keyboard.type("Zebra Blinds");
  await page.keyboard.press("Tab");
  await page.keyboard.type("Sho");
  await page.keyboard.press("Tab");
  await page.keyboard.type("600 100 200");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(names(page).last()).toHaveText("Zebra Blinds");
  await expect(page.getByRole("button", { name: "Add provider" })).toBeFocused();
});

test("focus stays in a dialog, and Escape closes it", async ({ page }) => {
  await enter(page, "Marc", "/chores/5");
  const button = page.getByRole("button", { name: "Delete", exact: true });
  await button.focus();
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("completions");
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press("Tab");
    expect(await dialog.evaluate((element) => element.contains(document.activeElement))).toBe(true);
  }
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(button).toBeFocused();
  await expect(panel(page, "History")).toBeVisible();
});

test("nothing is cut off on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await enter(page, "Marc");
  for (const [path, text] of Object.entries(SCREENS)) {
    await page.goto(path);
    await expect(page.locator("main").getByText(text).first()).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBeLessThanOrEqual(390);
  }
  await page.getByRole("button", { name: "Open menu" }).click();
  await page.getByRole("link", { name: "Chores" }).click();
  await expect(page.getByRole("heading", { name: "Chores", level: 1 })).toBeVisible();
});
