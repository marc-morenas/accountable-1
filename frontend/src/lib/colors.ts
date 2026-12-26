import type { ActivityKind, MemberColor, Stage } from "@/api/types";

/** Whole class names, so that Tailwind finds them. */

export const MEMBER_CLASS: Record<MemberColor, string> = {
  sea: "bg-primary text-ink",
  marigold: "bg-secondary text-ink",
  coral: "bg-tertiary text-ink",
  cerulean: "bg-info-strong text-white",
};

/** Behind small text, so Cerulean is the darker shade that white can be read on. */
export const STAGE_CLASS: Record<Stage, string> = {
  Idea: "bg-primary text-ink",
  Quoted: "bg-secondary text-ink",
  Planned: "bg-tertiary text-ink",
  "In progress": "bg-info-strong text-white",
  Done: "bg-ink text-white",
  Dropped: "bg-sea-mist text-ink",
};

export const STAGE_DOT: Record<Stage, string> = { ...STAGE_CLASS, "In progress": "bg-info" };

export const KIND_CLASS: Record<ActivityKind | "chore", string> = {
  note: "bg-info-tint text-info-strong",
  call: "bg-primary-tint text-primary-text",
  email: "bg-secondary-tint text-secondary-text",
  stage: "bg-column text-ink",
  chore: "bg-primary-tint text-primary-text",
};
