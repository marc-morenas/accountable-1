import type { DeleteImpact } from "@/api/types";
import { plural } from "./words";

export type Resource = "providers" | "people" | "projects" | "chores" | "activities";

const activities = (count: number) => plural(count, "activity", "activities");
const list = (parts: string[]) => (parts.length > 1 ? `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}` : (parts[0] ?? ""));
const sentences = (parts: (string | false | 0 | undefined)[], otherwise: string) => parts.filter(Boolean).join(" ") || otherwise;

/** What a member leaves for someone else to take over, or nothing. */
export function handover({ type, projects = 0, chores = 0, follow_ups = 0 }: DeleteImpact): string {
  if (type !== "member") return "";
  return list([
    ...(projects ? [plural(projects, "project")] : []),
    ...(chores ? [plural(chores, "chore")] : []),
    ...(follow_ups ? [plural(follow_ups, "open follow-up")] : []),
  ]);
}

/** What a delete does to linked records (R11), with the real counts. */
export function describeImpact(resource: Resource, impact: DeleteImpact): string {
  const { contacts = 0, projects = 0, completions = 0 } = impact;
  const logged = impact.activities ?? 0;
  switch (resource) {
    case "providers":
      return sentences(
        [
          contacts && `Its ${plural(contacts, "contact")} ${contacts === 1 ? "stays" : "stay"}, without a provider.`,
          projects && `Its ${plural(projects, "project")} ${projects === 1 ? "stays" : "stay"}, without a provider or contact.`,
        ],
        "Nothing else is linked to it.",
      );
    case "people":
      if (impact.last_member) return "The last household member can't be deleted.";
      if (impact.type === "member") {
        return "Activities about them are deleted. Activities they logged stay, marked Former member.";
      }
      return sentences(
        [
          logged && `Their ${activities(logged)} ${logged === 1 ? "is" : "are"} deleted.`,
          projects && `${plural(projects, "project")} ${projects === 1 ? "loses its" : "lose their"} main contact.`,
        ],
        "Nothing else is linked to them.",
      );
    case "projects":
      if (!logged) return "It has no activities.";
      return `Its ${activities(logged)}, including follow-ups, ${logged === 1 ? "is" : "are"} deleted.`;
    case "chores":
      return completions ? `Its history of ${plural(completions, "completion")} is deleted.` : "It has no history.";
    case "activities":
      return "This can't be undone.";
  }
}
