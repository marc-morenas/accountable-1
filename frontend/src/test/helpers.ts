/** Mounts a component with the real router and query client, on a fake API. */

import { QueryClient, VueQueryPlugin } from "@tanstack/vue-query";
import { flushPromises, mount, type VueWrapper } from "@vue/test-utils";
import { vi } from "vitest";
import { h, type Component } from "vue";
import { createMemoryHistory } from "vue-router";
import { createQueryClient } from "@/api/queryClient";
import { chooseMember } from "@/member/currentMember";
import { createAppRouter } from "@/router";
import type { Member } from "@/api/types";

export const NOW = "2026-12-20T14:00:00";

export const MARC: Member = { id: 1, name: "Marc", color: "sea" };
export const LAURA: Member = { id: 2, name: "Laura", color: "marigold" };

export interface Call {
  method: string;
  path: string;
  body: unknown;
  headers: Headers;
}

type Reply = unknown | ((call: Call) => unknown);

/** Answers "GET /my-day" and so on. A Response is passed through, anything else is sent as JSON. */
export function fakeApi(replies: Record<string, Reply>) {
  const calls: Call[] = [];
  const all: Record<string, Reply> = { "GET /members": [MARC, LAURA], ...replies };
  vi.stubGlobal("fetch", async (url: string, init: RequestInit = {}) => {
    const call: Call = {
      method: init.method ?? "GET",
      path: url.replace(/^\/api/, ""),
      body: init.body ? JSON.parse(String(init.body)) : undefined,
      headers: new Headers(init.headers),
    };
    calls.push(call);
    const reply = all[`${call.method} ${call.path}`];
    if (reply === undefined) throw new Error(`No fake reply for ${call.method} ${call.path}`);
    const value = await (typeof reply === "function" ? reply(call) : reply);
    if (value instanceof Response) return value;
    return Response.json(value, { headers: { "X-Now": NOW } });
  });
  return {
    calls,
    set: (key: string, reply: Reply) => (all[key] = reply),
    changes: () => calls.filter((call) => call.method !== "GET"),
  };
}

export const refuse = (status: number, detail: string) =>
  Response.json({ detail }, { status, headers: { "X-Now": NOW } });

export async function mountPage(
  component: Component,
  { props = {}, path = "/", member = 1 as number | null } = {},
): Promise<VueWrapper & { client: QueryClient }> {
  chooseMember(member);
  const router = createAppRouter(createMemoryHistory());
  await router.push(path);
  const client = createQueryClient();
  client.setDefaultOptions({ queries: { retry: false } });
  // A wrapper, so that slots and teleports behave as they do in the app.
  const wrapper = mount(
    { render: () => h(component, props) },
    { attachTo: document.body, global: { plugins: [router, [VueQueryPlugin, { queryClient: client }]] } },
  );
  await flushPromises();
  return Object.assign(wrapper, { client });
}

/** Dialogs and toasts are drawn at the end of the page, outside the component. */
export const page = () => document.body.textContent ?? "";

export function button(name: string | RegExp, root: ParentNode = document.body): HTMLButtonElement {
  const found = [...root.querySelectorAll<HTMLButtonElement>("button")].filter((element) => {
    const visible = element.cloneNode(true) as HTMLElement;
    visible.querySelectorAll("[aria-hidden=true]").forEach((hidden) => hidden.remove());
    const label = element.getAttribute("aria-label") ?? visible.textContent?.trim() ?? "";
    return typeof name === "string" ? label === name : name.test(label);
  });
  if (!found[0]) throw new Error(`No button called ${name}`);
  return found[0];
}

export async function click(element: HTMLElement) {
  element.click();
  await flushPromises();
}

export async function type(label: string, value: string) {
  const field = control(label) as HTMLInputElement;
  field.value = value;
  field.dispatchEvent(new Event(field.tagName === "SELECT" ? "change" : "input", { bubbles: true }));
  await flushPromises();
}

export function control(label: string): HTMLElement {
  const found = [...document.querySelectorAll("label")].find((l) => l.textContent?.trim().startsWith(label));
  const field = found && document.getElementById(found.htmlFor);
  if (!field) throw new Error(`No field called ${label}`);
  return field;
}
