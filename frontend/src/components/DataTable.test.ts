import { mount } from "@vue/test-utils";
import { beforeEach, expect, test } from "vitest";
import { createMemoryHistory } from "vue-router";
import { createAppRouter } from "@/router";
import DataTable, { type Column } from "./DataTable.vue";

interface Row {
  id: number;
  name: string;
  trade: string | null;
  cost: number;
}

const rows: Row[] = [
  { id: 1, name: "Volt", trade: "Electrical", cost: 900 },
  { id: 2, name: "aigua", trade: "Plumbing", cost: 10_000 },
  { id: 3, name: "Bright", trade: null, cost: 80 },
];
const columns: Column<Row>[] = [
  { key: "name", label: "Name", value: (row) => row.name, search: true },
  { key: "trade", label: "Trade", value: (row) => row.trade, search: true },
  { key: "cost", label: "Cost", value: (row) => row.cost },
];

let table: ReturnType<typeof make>;
const make = (props = {}) =>
  mount(DataTable<Row>, {
    props: { rows, total: rows.length, columns, defaultSort: "name", noun: "provider", path: "/providers", ...props },
    global: { plugins: [createAppRouter(createMemoryHistory())] },
  });
beforeEach(() => void (table = make()));

const names = () => table.findAll("tbody tr").map((row) => row.find("a").text());
const sortBy = (label: string) => table.findAll("thead button").find((b) => b.text() === label)!.trigger("click");
const sortOf = (label: string) => table.findAll("th").find((th) => th.text() === label)!.attributes("aria-sort");

test("starts in its default order, ignoring case", () => {
  expect(names()).toEqual(["aigua", "Bright", "Volt"]);
  expect(sortOf("Name")).toBe("ascending");
});

test("a heading sorts ascending, descending, then back to the default", async () => {
  await sortBy("Cost");
  expect(names()).toEqual(["Bright", "Volt", "aigua"]);
  expect(sortOf("Cost")).toBe("ascending");
  await sortBy("Cost");
  expect(names()).toEqual(["aigua", "Volt", "Bright"]);
  expect(sortOf("Cost")).toBe("descending");
  await sortBy("Cost");
  expect(names()).toEqual(["aigua", "Bright", "Volt"]);
  expect(sortOf("Cost")).toBe("none");
});

test("the default column goes descending on the first click", async () => {
  await sortBy("Name");
  expect(names()).toEqual(["Volt", "Bright", "aigua"]);
  await sortBy("Name");
  expect(names()).toEqual(["aigua", "Bright", "Volt"]);
});

test("empty values come last in both directions", async () => {
  await sortBy("Trade");
  expect(names()).toEqual(["Volt", "aigua", "Bright"]);
  await sortBy("Trade");
  expect(names()).toEqual(["aigua", "Volt", "Bright"]);
});

test("search ignores case and looks in the text columns only", async () => {
  const search = table.find("input[type=search]");
  await search.setValue("  VOLT ");
  expect(names()).toEqual(["Volt"]);
  expect(table.text()).toContain("1 of 3 providers");
  await search.setValue("plumb");
  expect(names()).toEqual(["aigua"]);
  await search.setValue("900");
  expect(names()).toEqual([]);
});

test("shows the count, and says so when nothing matches", async () => {
  expect(table.text()).toContain("3 providers");
  await table.find("input[type=search]").setValue("zzz");
  expect(table.text()).toContain("No providers match");
});

test("an empty table says so", () => {
  table = make({ rows: [], total: 0 });
  expect(table.text()).toContain("No providers yet");
});

test("rows filtered by the page keep the full count", () => {
  table = make({ rows: rows.slice(0, 1) });
  expect(table.text()).toContain("1 of 3 providers");
});

test("edit and delete say which row they're for", async () => {
  await table.find('button[aria-label="Edit Volt"]').trigger("click");
  await table.find('button[aria-label="Delete Volt"]').trigger("click");
  expect(table.emitted("edit")).toEqual([[rows[0]]]);
  expect(table.emitted("remove")).toEqual([[rows[0]]]);
});
