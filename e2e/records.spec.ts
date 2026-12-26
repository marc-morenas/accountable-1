import type { Page } from "@playwright/test";
import { choose, enter, expect, names, panel, save, test, toast } from "./fixtures";

/** Adds, finds, edits and deletes a record, with a refresh after each to see that it's kept. */
async function journey(
  page: Page,
  { noun, fill, name, renamed, warning }: { noun: string; fill: () => Promise<void>; name: string; renamed: string; warning: string },
) {
  await page.getByRole("button", { name: `Add ${noun}` }).first().click();
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Enter a name")).toBeVisible();
  await page.getByLabel("Name").fill(name);
  await fill();
  await save(page);
  await toast(page, "Saved");
  await page.reload();

  const search = page.getByRole("searchbox");
  await search.fill(name.toUpperCase());
  await expect(names(page)).toHaveText([name]);

  const row = page.getByRole("row").filter({ hasText: name });
  await row.hover();
  await row.getByRole("button", { name: `Edit ${name}` }).click();
  await page.getByLabel("Name").fill(renamed);
  await save(page);
  await page.reload();
  await search.fill(renamed);
  await expect(names(page)).toHaveText([renamed]);

  await page.getByRole("row").filter({ hasText: renamed }).hover();
  await page.getByRole("button", { name: `Delete ${renamed}` }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("heading")).toHaveText(`Delete ${renamed}?`);
  await expect(dialog).toContainText(warning);
  await dialog.getByRole("button", { name: "Delete" }).click();
  await expect(dialog).toHaveCount(0);
  await page.reload();
  await search.fill(renamed);
  await expect(page.locator("main")).toContainText(/No \w+ match/);
}

test("providers", async ({ page }) => {
  await enter(page, "Marc", "/providers");
  await expect(names(page)).toHaveCount(10);
  await expect(names(page).first()).toHaveText("Aigua Plumbing");
  await page.getByRole("button", { name: "Name" }).click();
  await expect(names(page).first()).toHaveText("Volt Electric");
  await page.getByRole("button", { name: "Name" }).click();
  await expect(names(page).first()).toHaveText("Aigua Plumbing");
  await page.getByLabel("Trade").selectOption("Roofing");
  await expect(names(page)).toHaveText(["Roofs & Co"]);
  await page.reload();
  await journey(page, {
    noun: "provider",
    name: "Tile World",
    renamed: "Tile Planet",
    fill: async () => {
      await page.getByRole("dialog").getByLabel("Trade").selectOption("Shop");
      await page.getByLabel("Website").fill("tileworld.example");
    },
    warning: "Nothing else is linked to it.",
  });
});

test("people", async ({ page }) => {
  await enter(page, "Marc", "/people");
  await page.getByRole("button", { name: "Provider", exact: true }).click();
  await expect(names(page).first()).toHaveText(/Jordi Riba|Marta Soler/);
  await journey(page, {
    noun: "person",
    name: "Berta Vila",
    renamed: "Berta Vilar",
    fill: async () => {
      await page.getByRole("dialog").getByLabel("Type").selectOption("contact");
      await choose(page, "Provider", "Volt Electric");
      await page.getByLabel("Email").fill("berta@example.com");
    },
    warning: "Nothing else is linked to them.",
  });
});

test("projects", async ({ page }) => {
  await enter(page, "Laura", "/projects");
  await page.getByRole("button", { name: "Budget" }).click();
  await expect(names(page).first()).toHaveText("Kids' room shelves");
  await page.getByRole("button", { name: "Budget" }).click();
  await expect(names(page).first()).toHaveText("Kitchen renovation");
  await journey(page, {
    noun: "project",
    name: "New curtains",
    renamed: "Long curtains",
    fill: async () => {
      await page.getByLabel("Budget").fill("249.50");
      await page.getByLabel("Target date").fill("2027-02-01");
      await choose(page, "Provider", "Handy DIY");
    },
    warning: "It has no activities.",
  });
});

test("chores", async ({ page }) => {
  await enter(page, "Marc", "/chores");
  await journey(page, {
    noun: "chore",
    name: "Dust the shelves",
    renamed: "Dust the bookcase",
    fill: async () => {
      await choose(page, "Assignee", "Pau");
      await page.getByLabel("Repeats").selectOption("weekly");
      await page.getByRole("button", { name: "Save" }).click();
      await expect(page.getByRole("dialog")).toContainText(/Choose at least one day/);
      await page.getByRole("dialog").getByText("Wed", { exact: true }).click();
    },
    warning: "It has no history.",
  });
});

test("the money and dates typed in a form show on the project's page", async ({ page }) => {
  await enter(page, "Marc", "/projects");
  await page.getByRole("button", { name: "Add project" }).click();
  await page.getByLabel("Name").fill("New curtains");
  await page.getByLabel("Budget").fill("249.50");
  await page.getByLabel("Actual cost").fill("300");
  await page.getByLabel("Target date").fill("2026-12-01");
  await save(page);
  await page.getByRole("link", { name: "New curtains" }).click();
  const main = page.locator("main");
  await expect(main).toContainText("€249.50");
  await expect(main).toContainText("€300");
  await expect(main).toContainText("1 Dec 2026");
  await expect(main.getByText("Late", { exact: true })).toBeVisible();
  await expect(main.getByText("Over budget", { exact: true })).toBeVisible();
});

test("deleting a provider that's in use says what happens, and it does", async ({ page }) => {
  await enter(page, "Marc", "/providers");
  await page.getByRole("link", { name: "Aigua Plumbing" }).click();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(page.getByRole("dialog")).toContainText("Its 2 contacts stay, without a provider. Its 2 projects stay, without a provider or contact.");
  await page.getByRole("dialog").getByRole("button", { name: "Delete" }).click();
  await expect(page).toHaveURL(/\/providers$/);
  await expect(names(page)).toHaveCount(9);
  await page.goto("/projects/9");
  await expect(page.getByRole("heading", { name: "Replace kitchen tap" })).toBeVisible();
  await expect(page.locator("main")).not.toContainText("Aigua Plumbing");
  await page.goto("/people");
  await expect(page.getByRole("link", { name: "Jordi Riba" })).toBeVisible();
});

test("linked records are shown on each other's pages, as links", async ({ page }) => {
  await enter(page, "Marc", "/people");
  await page.getByLabel("Type").selectOption("member");
  await expect(names(page)).toHaveText(["Laura", "Marc", "Nina", "Pau"]);
  await page.getByLabel("Type").selectOption("contact");
  await expect(names(page)).toHaveCount(14);

  const main = page.locator("main");
  await page.goto("/providers");
  await main.getByRole("link", { name: "Costa Building" }).click();
  await expect(main.getByRole("link", { name: "Joana Costa" })).toBeVisible();
  await expect(main.getByRole("link", { name: "Kitchen renovation" })).toBeVisible();
  await expect(main).toContainText("€18,000 budget · €11,240 spent");

  await main.getByRole("link", { name: "Joana Costa" }).click();
  await expect(main.getByRole("link", { name: "Costa Building" })).toBeVisible();
  await expect(main.getByRole("link", { name: "Bathroom tiles" })).toBeVisible();

  await main.getByRole("link", { name: "Bathroom tiles" }).click();
  for (const name of ["Costa Building", "Joana Costa", "Laura"]) await expect(main.getByRole("link", { name })).toBeVisible();

  await main.getByRole("link", { name: "Laura" }).click();
  await expect(panel(page, "Chores")).toContainText("Wash the dishes");
  await expect(panel(page, "Projects they own")).toContainText("Kitchen renovation");
  await expect(panel(page, "Open follow-ups")).toContainText("Chase the tile samples");
});
