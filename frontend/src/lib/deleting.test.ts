import { expect, test } from "vitest";
import { describeImpact, handover } from "./deleting";

test.each([
  ["providers", { contacts: 3, projects: 2 }, "Its 3 contacts stay, without a provider. Its 2 projects stay, without a provider or contact."],
  ["providers", { contacts: 1, projects: 0 }, "Its 1 contact stays, without a provider."],
  ["providers", { contacts: 0, projects: 0 }, "Nothing else is linked to it."],
  ["people", { type: "contact", activities: 4, projects: 1 }, "Their 4 activities are deleted. 1 project loses its main contact."],
  ["people", { type: "contact", activities: 1, projects: 2 }, "Their 1 activity is deleted. 2 projects lose their main contact."],
  ["people", { type: "contact", activities: 0, projects: 0 }, "Nothing else is linked to them."],
  ["people", { type: "member", last_member: true }, "The last household member can't be deleted."],
  ["people", { type: "member", projects: 2, chores: 5, follow_ups: 1 }, "Activities about them are deleted. Activities they logged stay, marked Former member."],
  ["projects", { activities: 7 }, "Its 7 activities, including follow-ups, are deleted."],
  ["projects", { activities: 0 }, "It has no activities."],
  ["chores", { completions: 40 }, "Its history of 40 completions is deleted."],
  ["chores", { completions: 0 }, "It has no history."],
  ["activities", {}, "This can't be undone."],
] as const)("%s %o", (resource, impact, sentence) => {
  expect(describeImpact(resource, impact)).toBe(sentence);
});

test("what a member leaves to someone else", () => {
  expect(handover({ type: "member", projects: 2, chores: 5, follow_ups: 1 })).toBe("2 projects, 5 chores and 1 open follow-up");
  expect(handover({ type: "member", projects: 0, chores: 1, follow_ups: 0 })).toBe("1 chore");
  expect(handover({ type: "member", projects: 0, chores: 0, follow_ups: 0 })).toBe("");
  expect(handover({ type: "contact", projects: 2 })).toBe("");
});
