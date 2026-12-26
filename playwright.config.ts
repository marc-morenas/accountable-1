import { defineConfig } from "@playwright/test";
import { API_PORT, WEB_PORT, appEnvironment, prepare } from "./e2e/app";

// Its own ports, database and clock, so the tests never touch your data
// and can run while the app is open.
prepare();

export default defineConfig({
  testDir: "e2e",
  // The tests share one database, so they take turns.
  workers: 1,
  timeout: 45_000,
  expect: { timeout: 7_000 },
  reporter: [["list"]],
  use: {
    channel: "chrome",
    baseURL: `http://localhost:${WEB_PORT}`,
    viewport: { width: 1440, height: 900 },
    trace: "retain-on-failure",
  },
  webServer: [
    {
      command: `uv run uvicorn --factory accountable.main:create_app --host 127.0.0.1 --port ${API_PORT} --log-level warning`,
      url: `http://127.0.0.1:${API_PORT}/api/members`,
      env: appEnvironment(),
    },
    {
      command: "npm run dev -w frontend",
      url: `http://localhost:${WEB_PORT}`,
      env: appEnvironment(),
    },
  ],
});
