/** The copy of the app that the tests use: its ports, files and clock. */

import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

export const API_PORT = 8100;
export const WEB_PORT = 5273;

const root = resolve(import.meta.dirname, "..");
const folder = join(root, "tmp", "e2e");

/** Sunday 20 December 2026, the day used in the mockups. */
export const NOW = "2026-12-20T14:00:00";

interface Copy {
  apiPort?: number;
  webPort?: number;
  database?: string;
}

export const databasePath = (name: string) => join(folder, name);

export function appEnvironment({ apiPort = API_PORT, webPort = WEB_PORT, database = "test.db" }: Copy = {}) {
  return {
    ...(process.env as Record<string, string>),
    ACCOUNTABLE_DB: databasePath(database),
    ACCOUNTABLE_NOW_FILE: join(folder, "now.txt"),
    ACCOUNTABLE_API_PORT: String(apiPort),
    ACCOUNTABLE_WEB_PORT: String(webPort),
    ACCOUNTABLE_VITE_CACHE: join(folder, `vite-${webPort}`),
  };
}

export function prepare() {
  mkdirSync(folder, { recursive: true });
  setNow(NOW);
}

/** Moves the server's clock, such as to the next day. */
export function setNow(now: string) {
  writeFileSync(join(folder, "now.txt"), now);
}

/** Erases the test database and loads the sample data, with the app still running. */
export function seed(database = "test.db") {
  execFileSync("uv", ["run", "--no-sync", "python", "-m", "accountable.seed"], {
    cwd: root,
    env: appEnvironment({ database }),
  });
}

export function erase(database: string) {
  rmSync(databasePath(database), { force: true });
}
