import { expect, test, vi } from "vitest";
import App from "@/App.vue";
import { request } from "@/api/client";
import { button, click, fakeApi, mountPage, page, refuse } from "@/test/helpers";
import { chooseMember } from "./currentMember";

const emptyDay = {
  member: { id: 1, name: "Marc", color: "sea" },
  today: "2026-12-20",
  counts: { overdue: 0, due_today: 0, done_today: 0, to_do: 0, coming_up: 0 },
  overdue: [], today_items: [], coming_up: [], done_today: [],
};

test("asks who's using Accountable when nobody is saved, then opens My day", async () => {
  fakeApi({ "GET /my-day": emptyDay });
  await mountPage(App, { member: null, path: "/people" });
  expect(page()).toContain("Who's using Accountable?");
  await click(button("Marc"));
  await vi.waitFor(() => expect(page()).toContain("Marc's day"));
  expect(localStorage.getItem("accountable.member")).toBe("1");
});

test("asks again when the saved member was deleted", async () => {
  fakeApi({ "GET /my-day": () => refuse(400, "Choose who's using Accountable first.") });
  await mountPage(App, { member: 99 });
  expect(page()).toContain("Who's using Accountable?");
});

test("Switch goes back to the picker", async () => {
  fakeApi({ "GET /my-day": emptyDay });
  await mountPage(App, { member: 1 });
  expect(page()).not.toContain("Who's using Accountable?");
  await click(button("Switch"));
  expect(page()).toContain("Who's using Accountable?");
  expect(localStorage.getItem("accountable.member")).toBeNull();
});

test("the chosen member is sent with every request", async () => {
  const api = fakeApi({ "GET /projects": [], "POST /projects": {} });
  chooseMember(2);
  await request("GET", "/projects");
  await request("POST", "/projects", { name: "Shed" });
  chooseMember(null);
  await request("GET", "/projects");
  expect(api.calls.map((call) => call.headers.get("X-Member-Id"))).toEqual(["2", "2", null]);
});

test("the server's own message is reported, or a plain one if it can't be reached", async () => {
  fakeApi({
    "GET /projects": () => refuse(409, "Not allowed."),
    "GET /people": () => new Response("Bad gateway", { status: 502 }),
    "GET /chores": () => Promise.reject(new TypeError("Failed to fetch")),
  });
  await expect(request("GET", "/projects")).rejects.toThrow("Not allowed.");
  await expect(request("GET", "/people")).rejects.toThrow("Can't reach Accountable");
  await expect(request("GET", "/chores")).rejects.toThrow("Can't reach Accountable");
});
