import { test as base, expect, type Page } from "@playwright/test";
import { NOW, seed, setNow } from "./app";

/**
 * Every test starts from fresh sample data on the same day, and fails on any console error
 * or warning. A test that breaks something on purpose adds what it expects to `allowed`.
 */
export const test = base.extend<{ fresh: void; allowed: RegExp[] }>({
  allowed: async ({}, use) => use([]),
  fresh: [
    async ({}, use) => {
      setNow(NOW);
      seed();
      await use();
    },
    { auto: true },
  ],
  context: async ({ context, allowed }, use) => {
    const problems = watchConsole(context);
    await use(context);
    expect(problems.filter((text) => !allowed.some((pattern) => pattern.test(text)))).toEqual([]);
  },
});

export function watchConsole(context: import("@playwright/test").BrowserContext): string[] {
  const problems: string[] = [];
  context.on("console", (message) => {
    if (["error", "warning"].includes(message.type())) problems.push(`${message.text()} ${message.location().url}`);
  });
  context.on("weberror", (error) => problems.push(String(error.error())));
  return problems;
}

export { expect };

export async function enter(page: Page, name = "Marc", address?: string) {
  await page.goto("/");
  await page.getByRole("button", { name }).click();
  await expect(page.getByRole("heading", { name: `${name}'s day` })).toBeVisible();
  if (address) await page.goto(address);
}

export const panel = (page: Page, title: string) =>
  page.locator("section").filter({ has: page.getByRole("heading", { name: title, exact: true }) });

/** Waits for a toast with this text. */
export async function toast(page: Page, text: string | RegExp) {
  await expect(page.locator("[data-sonner-toast]").filter({ hasText: text }).first()).toBeVisible();
}

export async function open(page: Page, section: string) {
  await page.getByRole("navigation", { name: "Sections" }).getByRole("link", { name: section }).click();
}

/** Chooses from a field with search, by typing part of the name. */
export async function choose(page: Page, label: string, name: string) {
  await page.getByRole("combobox", { name: label }).fill(name);
  await page.getByRole("option", { name, exact: true }).click();
}

export async function save(page: Page) {
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
}

/** The first cell of every row in the page's table, without its badges. */
export const names = (page: Page) => page.locator("tbody tr td:first-child > a");

/** The value of one dashboard tile. */
export const tile = (page: Page, name: string) =>
  page.locator("dl > div").filter({ has: page.getByText(name, { exact: true }) }).locator("dd span").first();
