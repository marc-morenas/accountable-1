/** What the API returns. Dates are "YYYY-MM-DD" and money is whole cents. */

export const STAGES = ["Idea", "Quoted", "Planned", "In progress", "Done", "Dropped"] as const;
export type Stage = (typeof STAGES)[number];

export const TRADES = [
  "Plumbing", "Electrical", "Heating", "Building", "Carpentry", "Painting", "Roofing",
  "Gardening", "Cleaning", "Appliances", "Insurance", "Utilities", "Shop", "Other",
] as const;
export type Trade = (typeof TRADES)[number];

export type MemberColor = "sea" | "marigold" | "coral" | "cerulean";
export type Repeat = "daily" | "weekly" | "monthly";
export type ActivityKind = "note" | "call" | "email" | "stage";

export interface Member {
  id: number;
  name: string;
  color: MemberColor;
}

export interface Provider {
  id: number;
  name: string;
  website: string | null;
  phone: string | null;
  trade: Trade;
  notes: string | null;
}

export interface ProviderRow extends Provider {
  contact_count: number;
  project_count: number;
}

export interface Person {
  id: number;
  name: string;
  type: "member" | "contact";
  email: string | null;
  phone: string | null;
  job_title: string | null;
  provider_id: number | null;
  provider_name: string | null;
  color: MemberColor | null;
}

export interface Project {
  id: number;
  name: string;
  owner_id: number;
  owner: Member;
  provider_id: number | null;
  provider_name: string | null;
  contact_id: number | null;
  contact_name: string | null;
  stage: Stage;
  position: number;
  budget_cents: number;
  actual_cost_cents: number;
  target_date: string | null;
  finish_date: string | null;
  notes: string | null;
  late: boolean;
  over_budget: boolean;
  finish_status: "on_time" | "late" | null;
}

export interface Schedule {
  repeat: Repeat;
  weekdays: number[] | null;
  month_day: number | null;
}

export interface Chore extends Schedule {
  id: number;
  name: string;
  assignee_id: number;
  assignee: Member;
  start_date: string;
  notes: string | null;
  outstanding: string[];
  overdue_count: number;
  due_today: boolean;
  next_due: string;
  last_done: string | null;
}

export interface Completion {
  id: number;
  due_date: string;
  done_at: string;
  on_time: boolean;
}

export interface ChoreDetail extends Chore {
  next_dates: string[];
  history: (Completion & { done_by: Member | null })[];
}

export interface About {
  type: "person" | "project" | "chore";
  id: number;
  name: string;
}

export interface Activity {
  id: number;
  kind: ActivityKind;
  person_id: number | null;
  project_id: number | null;
  about: About;
  description: string;
  occurred_at: string;
  logged_by: Member | null;
  follow_up_date: string | null;
  follow_up_for_id: number | null;
  follow_up_for: Member | null;
  follow_up_done: boolean;
}

/** One row for a chore, however many of its days are outstanding. */
export interface ChoreDue extends Schedule {
  chore_id: number;
  name: string;
  assignee: Member;
  due_date: string;
  days_overdue: number;
  overdue_count: number;
  due_today: boolean;
}

export interface FollowUp {
  activity_id: number;
  description: string;
  about: About;
  for: Member | null;
  due_date: string;
  days_overdue: number;
}

export type DayItem = ({ kind: "chore" } & ChoreDue) | ({ kind: "follow_up" } & FollowUp);

export type UpcomingItem =
  | ({ kind: "chore"; chore_id: number; name: string; due_date: string } & Schedule)
  | ({ kind: "follow_up" } & FollowUp);

export type DoneItem =
  | { kind: "chore"; chore_id: number; name: string; done_at: string; completion_ids: number[] }
  | ({ kind: "follow_up"; done_at: string } & FollowUp);

export interface MyDay {
  member: Member;
  today: string;
  counts: { overdue: number; due_today: number; done_today: number; to_do: number; coming_up: number };
  overdue: DayItem[];
  today_items: DayItem[];
  coming_up: { date: string; items: UpcomingItem[] }[];
  done_today: DoneItem[];
}

export interface ProjectDue {
  id: number;
  name: string;
  owner: Member;
  provider_name: string | null;
  stage: Stage;
  target_date: string;
  days_left: number;
}

export interface Dashboard {
  today: string;
  tiles: {
    chores_due_today: number;
    overdue_chores: number;
    oldest_overdue_days: number;
    projects_on_time: number;
    open_projects: number;
    projects_without_date: number;
    late_projects: number;
  };
  chores_due: ChoreDue[];
  late_projects: ProjectDue[];
  upcoming_projects: ProjectDue[];
  chores_this_week: { member: Member; on_time: number; late: number; overdue: number }[];
  projects_by_stage: { stage: Stage; count: number }[];
  follow_ups: FollowUp[];
  projects_finished: { month: string; on_time: number; late: number; no_target: number }[];
  recent: { kind: ActivityKind | "chore"; text: string; about: About; by: Member | null; at: string }[];
}

export type ProviderDetail = Provider & { contacts: Person[]; projects: Project[] };
export type PersonDetail = Person & { projects: Project[]; chores?: Chore[]; follow_ups?: FollowUp[] };

/** What the delete dialog needs to know. Each kind of record fills in its own counts. */
export interface DeleteImpact {
  type?: "member" | "contact";
  contacts?: number;
  projects?: number;
  chores?: number;
  follow_ups?: number;
  activities?: number;
  completions?: number;
  last_member?: boolean;
}
