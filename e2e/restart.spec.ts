import { spawn, type ChildProcess } from "node:child_process";
import { once } from "node:events";
import { appEnvironment, erase, seed } from "./app";
import { enter, expect, names, save, test } from "./fixtures";

// A copy of the app of its own, so that it can be stopped.
const copy = { apiPort: 8101, webPort: 5274, database: "restart.db" };
const address = `http://localhost:${copy.webPort}`;
let running: ChildProcess[] = [];

async function start() {
  const env = appEnvironment(copy);
  running = [
    spawn("uv", ["run", "--no-sync", "uvicorn", "--factory", "accountable.main:create_app", "--host", "127.0.0.1", "--port", String(copy.apiPort), "--log-level", "warning"], { env }),
    spawn(process.execPath, ["../node_modules/vite/bin/vite.js"], { cwd: "frontend", env }),
  ];
  await expect(async () => expect((await fetch(`${address}/api/members`)).ok).toBe(true)).toPass({ timeout: 20_000 });
}

async function stop() {
  const stopping = running.filter((child) => child.exitCode === null && child.signalCode === null);
  running = [];
  await Promise.all(stopping.map((child) => (child.kill(), once(child, "exit"))));
}

test.afterEach(async () => {
  await stop();
  erase(copy.database);
});

test("changes survive a restart, and the reset brings back the sample data", async ({ browser }) => {
  erase(copy.database);
  await start(); // With no file yet: this creates it and fills it
  const page = await (await browser.newContext({ baseURL: address })).newPage();
  await enter(page, "Marc", "/providers");
  await expect(names(page)).toHaveCount(10);
  await page.getByRole("button", { name: "Add provider" }).click();
  await page.getByLabel("Name").fill("Tile World");
  await page.getByRole("dialog").getByLabel("Trade").selectOption("Shop");
  await save(page);
  await page.goto("about:blank");

  await stop();
  await start();
  await page.goto("/providers");
  await expect(names(page)).toHaveCount(11);
  await expect(page.getByRole("link", { name: "Tile World" })).toBeVisible();

  seed(copy.database); // npm run seed, with the app still running
  await page.reload();
  await expect(names(page)).toHaveCount(10);
  await expect(page.getByRole("link", { name: "Tile World" })).toHaveCount(0);
});
