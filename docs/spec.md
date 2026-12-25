# Spec: the Accountable MVP

This spec turns `docs/intent.md` into requirements and a design for the household MVP: home projects, chores and follow-ups for one family, shared on the home network. The `brand` skill (`.claude/skills/brand/`) governs the look. The technology is in `docs/TECH_STACK.md`.

## Concerns

Each concern has a proposed answer, and the spec below follows that answer. Change any you disagree with and the spec gets updated to match.

1. **Nobody on the Wi-Fi needs a password.** With no sign-in, anyone on the home network, guests included, can see, change and delete everything, and can pretend to be any member. *Proposed:* accept this for the MVP, as the intent does, and say so in the run instructions. The backend listens only on the computer itself, and only the frontend is open to the network.
2. **Monthly spend can't be worked out from the data.** *Settled:* the dashboard shows no financial information (R7), so the monthly cost chart is gone. Spending by date would need dated cost entries, which belong with bills in a later intent.
3. **Missed chores pile up.** A daily chore nobody ticks for two weeks leaves 14 overdue occurrences. *Proposed:* My day shows one row per chore, with a count such as "3 overdue". Ticking it marks every outstanding occurrence up to today as done, each counted as late. Each occurrence's history is still kept.
4. **What counts as "today".** *Proposed:* the local date of the computer that runs Accountable. All dates are calendar dates with no time zone, and the server works out what's due and what's overdue.
5. **Monthly chores on the 29th to 31st.** *Proposed:* in shorter months they fall on the last day of the month.
6. **Changing a chore's schedule.** *Proposed:* a new repeat or start date applies from today. Overdue occurrences under the old schedule are cleared, and finished ones stay in the history. Reassigning a chore moves its overdue occurrences to the new person.
7. **Deleting a household member.** Projects need an owner and chores need an assignee. *Proposed:* the delete dialog asks which member takes over their projects, chores and open follow-ups. Activities they logged stay, marked "Former member". You can't delete the last member. If you delete yourself, you go back to choosing who you are.
8. **Finish date when a project is done.** *Settled:* a project keeps two dates, a target date and an actual finish date (decided by Marco, 25 December 2026). This replaces the single "target or actual finish date" in `docs/intent.md`. Moving a project to Done sets the finish date to today and leaves the target date alone, so the app can say whether it finished on time. The rules are in R4.
9. **Two people editing at once.** Changes show up for others only when they refresh, and the last save wins. Two people reordering the same pipeline column at once can see different orders until they refresh. *Proposed:* accept this for the MVP. There are no live updates and no conflict warnings.
10. **Phones on the home network.** Phone layouts are out of scope, but family members will open it on their phones. *Proposed:* no phone layout, but pages stay usable on a narrow screen, with nothing cut off and side scrolling where needed. My day in particular should work on a phone.
11. **Scope.** Chores, My day and network sharing add a lot to a CRM-sized MVP. *Proposed:* keep everything as the intent says. If the build has to shrink, Chores goes first and My day keeps only follow-ups.
12. **Chore stats per member.** A sibling can tick someone else's chore. *Proposed:* the dashboard's chore figures are grouped by the chore's assignee. The history shows who actually ticked it.

## Requirements

### R1. Running it

- `npm run dev` starts the backend and the frontend together on Mac, Linux and Windows. No internet connection is needed once dependencies are installed.
- The frontend dev server listens on every network interface (port 5173), so other computers on the home network can open it. The backend listens on `127.0.0.1:8000` only. The frontend reaches it through a `/api` proxy, so the browser only ever talks to the frontend.
- On startup the console prints the local address and the network address. `docs/STATUS.md` explains how to open it from another computer, and that the operating system may ask to allow incoming connections the first time.
- The data lives in one SQLite file (`backend/data/accountable.db`, ignored by git). If the file doesn't exist, the backend creates it and fills it with the sample data.
- `npm run seed` deletes all data and reloads the sample data. Sample dates are relative to the day the seed runs, so the data always looks current.
- `npm test` runs the frontend unit tests, the backend unit tests and the Playwright end-to-end tests against a separate test database, and fails if any test fails.

### R2. Who you are

- When a browser has no member chosen, or the chosen member was deleted, Accountable shows a full-page **Who's using Accountable?** screen with one large button per household member: avatar, name.
- The choice is saved in the browser's local storage and sent with every API request in an `X-Member-Id` header. The backend uses it to record who logged, ticked or moved something. A request that changes data without a valid member is refused with 400.
- The header always shows the current member's avatar and name, with **Switch** going back to the picker.
- Each household member has a color from the brand palette, given in the order members were added: Sea Green, Marigold, Coral, Cerulean, then repeating. Avatars show initials on that color.

### R3. Sections and navigation

There are seven sections in a sidebar, in this order: **My day** (landing page), **Dashboard**, **Chores**, **Projects**, **Pipeline**, **Providers**, **People**. Every record has its own page with its own address (`/projects/12`), so the back button and refresh work.

| Path | Screen |
|---|---|
| `/` | My day |
| `/dashboard` | Dashboard |
| `/chores`, `/chores/:id` | Chores table, chore page |
| `/projects`, `/projects/:id` | Projects table, project page |
| `/pipeline` | Pipeline board |
| `/providers`, `/providers/:id` | Providers table, provider page |
| `/people`, `/people/:id` | People table, person page |

### R4. Records

Money is stored as whole cents (integers) in euros. Dates are `YYYY-MM-DD`. Timestamps are local date-times. Every table has `id`, `created_at` and `updated_at`.

**Provider**

| Field | Rules |
|---|---|
| name | required, up to 120 characters |
| website | optional, a URL; shown as a link that opens in a new tab |
| phone | optional |
| trade | required, one of: Plumbing, Electrical, Heating, Building, Carpentry, Painting, Roofing, Gardening, Cleaning, Appliances, Insurance, Utilities, Shop, Other |
| notes | optional, long text |

**Person**

| Field | Rules |
|---|---|
| name | required |
| type | required: `member` (household member) or `contact` (provider contact) |
| email, phone | optional |
| job_title | provider contacts only, optional |
| provider_id | provider contacts only, optional |
| color | members only; given by the system (R2) |

A person's type can't be changed after they're created. Members are always people.

**Project**

| Field | Rules |
|---|---|
| name | required |
| owner_id | required, a household member; defaults to the current member |
| provider_id | optional |
| contact_id | optional, a provider contact; if a provider is set, only that provider's contacts can be chosen |
| stage | required: Idea, Quoted, Planned, In progress, Done, Dropped |
| position | a number for the order within its pipeline column (R9) |
| budget_cents | required, 0 or more |
| actual_cost_cents | required, 0 or more, defaults to 0 |
| target_date | optional: when the project should be finished; kept once it's Done |
| finish_date | the day it was actually finished. Done projects always have one and no other stage does; it can't be in the future |
| notes | optional |

- **Open** means any stage except Done and Dropped.
- **Late** means open, with a target date before today.
- **Finished on time** means Done, with a finish date on or before the target date. **Finished late** means Done, with a finish date after it. A Done project without a target date is neither.
- When a project becomes Done, by a drag, an edit or being added at that stage, its finish date is set to today. It can be changed in the form, for a project marked Done some days after it was finished.
- When a project leaves Done, its finish date is cleared. Its target date stays, so it shows as Late if that date has passed.
- **Over budget** means a budget above 0 and an actual cost above it. Done projects can be over budget too.

**Chore**

| Field | Rules |
|---|---|
| name | required |
| assignee_id | required, a household member |
| repeat | required: `daily`, `weekly` or `monthly` |
| weekdays | weekly only: one or more of Mon to Sun |
| month_day | monthly only: 1 to 31 (concern 5) |
| start_date | required, defaults to today |
| schedule_from | set by the system: the start date, moved to today whenever the repeat or start date is edited (concern 6) |
| notes | optional |

**Chore completion**: `chore_id`, `due_date`, `done_at` (timestamp), `done_by_id` (a member, or empty for a former member). There's at most one per chore per due date.

**Activity**

| Field | Rules |
|---|---|
| kind | `note`, `call`, `email`, or `stage` (made by the system on a stage change) |
| person_id / project_id | exactly one is set |
| description | required for note, call and email |
| occurred_at | required, defaults to now |
| logged_by_id | the current member; empty once that member is deleted ("Former member") |
| follow_up_date | optional |
| follow_up_for_id | a household member; required when there's a follow-up date, defaults to the current member |
| follow_up_done | true or false; a follow-up is open while it's false |
| follow_up_done_at | set when marked done |

Stage entries have the text "Moved from {old} to {new} by {member}". They can be deleted but not edited, and they never have a follow-up.

### R5. Chore schedule

- A chore is **due** on every date from `schedule_from` onwards that matches its repeat:
  - daily: every day
  - weekly: the chosen weekdays
  - monthly: day `month_day`, or the month's last day if the month is shorter
- An occurrence is **outstanding** if its due date is today or earlier and it has no completion. It's **overdue** if the due date is before today.
- Only outstanding occurrences can be ticked. Upcoming ones are shown but can't be ticked.
- Ticking a chore on My day marks every outstanding occurrence done, with `done_at` now and `done_by` the current member (concern 3). Ticking from the chore page marks one chosen occurrence.
- A completion is **on time** if `done_at` falls on the due date, and **late** if after it.
- A tick can be undone: from the toast straight after ticking, or from the chore's history. Undoing deletes the completion, so the occurrence is outstanding again.
- Nothing is generated ahead of time. Due dates are calculated when needed, and only completions are stored.

### R6. My day

For the current member, worked out on the server (`GET /api/my-day`):

1. **Overdue**: the chores assigned to them with overdue occurrences (one row each, oldest due date and count), and the open follow-ups for them with a date before today. Oldest first.
2. **Today**: the chores due today that aren't done yet, and the follow-ups for them dated today.
3. **Coming up**: the next 7 days, grouped by day, read-only.
4. **Done today**: what they ticked or finished today, crossed out and muted, with undo.

- A chore row shows the name, how it repeats and how overdue it is, with a round tick button.
- A follow-up row shows the description, what it's about (person or project, as a link) and its date, with a tick button that marks it done.
- One click ticks it. The row moves to Done today straight away, and a toast says "Done · Undo" for 6 seconds.
- When there's nothing overdue or due today, the page says "Nothing due today" with the count coming up.
- At the top: a heading with the member's name and today's date, and counts for overdue, due today and done today.

### R7. Dashboard

The dashboard answers two questions for the whole household: what's on time, and what's due. It covers chores and projects, and shows **no financial information**: no budgets, costs, spending, overspend or Over budget badges. Money stays on the Projects table, the Pipeline, and the project and provider pages. This replaces the money figures and charts that `docs/intent.md` asks for on the dashboard, including the line chart in its success criterion 10 (decided by Marco, 25 December 2026). Text a member typed, such as a note that mentions a price, is shown as written.

All figures come from one endpoint (`GET /api/dashboard`), which returns no money fields, and match the data exactly.

| Block | Content |
|---|---|
| Key figures (4 tiles) | Chores due today (not done yet) · Overdue chores (count, and how overdue the oldest is) · Projects on time (count, out of all open projects, and how many have no date) · Late projects (count) |
| Chores due | Everyone's overdue chores, then those due today and not done. One row per chore, oldest first: name, assignee, how it repeats, how overdue, with a tick (R5) |
| Projects due | A bar splitting open projects into on time, late and no date. Then late projects, then those due in the next 30 days, soonest first: name, owner, provider, stage, target date and days late or left, linked |
| Chores this week | For each member, chores due this week up to today: done on time, done late, still overdue, as stacked horizontal bars in green, amber and raspberry, grouped by assignee (concern 12), with the household's total done on time |
| Projects by stage | Number of projects at each stage from Idea to Done, in stage colors |
| Follow-ups | Overdue and the next 7 days, for everyone, each showing who it's for, with a tick to mark done |
| Projects finished | Stacked bar chart of projects finished each month, by finish date, last 12 months: finished on time, finished late, no target date |
| Recent activity | The latest 10 activities and chore ticks, with who did them and when, linked |

- A project is **on time** if it's open and its target date is today or later. **Late** is defined in R4. Open projects without a target date are counted separately, as neither.
- The tiles and Projects due cover open projects only. Done projects appear in Projects finished, as finished on time or finished late (R4).
- The week runs Monday to Sunday. The chart shows months with nothing in them as zero.

### R8. Tables

Every table (Chores, Projects, Providers, People) has:

- A search box that filters as you type, on the name and the main text columns, ignoring case.
- Sorting by clicking a column heading: ascending, descending, then back to the default.
- An **Add** button that opens the form.
- **Edit** and **Delete** on each row. Clicking a row opens the record's page.
- A count, such as "12 projects", and an empty state when nothing matches.
- No paging: the data is small and everything loads at once. Search and sorting happen in the browser.

| Table | Columns | Default sort | Extras |
|---|---|---|---|
| Projects | Name, Stage, Owner, Provider, Budget, Actual cost, Target date, Finished | Target date | Stage filter; Late and Over budget badges |
| Chores | Name, Assignee, Repeats, Next due, Last done | Next due | Assignee filter; overdue count badge |
| Providers | Name, Trade, Phone, Website, Contacts, Projects | Name | Trade filter |
| People | Name, Type, Provider, Job title, Email, Phone | Name | Type filter: All, Household, Provider contacts |

Repeats are written in plain words: "Every day", "Weekly on Mon, Thu", "Monthly on the 1st".

### R9. Pipeline

- Six columns: Idea, Quoted, Planned, In progress, Done, Dropped. Each column header shows the stage, the count, the total budget and the total actual cost.
- At the top: the open projects' count, total budget and total actual cost.
- A card shows the name, the owner's avatar, the provider, the budget and actual cost, the target date (the finish date once Done), and Late and Over budget badges.
- Drag a card to any place in any column, or to a new place in its own column. It stays exactly where it was dropped:
  - The new `position` is set between its neighbours and saved with one `PATCH /api/projects/:id/move {stage, position}`.
  - If positions get too close together, the server renumbers that column.
- When a card moves, the board updates the totals straight away, without waiting for the server. If the save fails, the card goes back and an error toast shows.
- A stage change records a stage activity (R4) and applies the finish-date rules (R4).
- Each column has **+ Add project**, which opens the form with that stage chosen and puts the new card at the bottom of the column.
- Clicking a card opens the project page.
- Dragging works with a mouse and with the keyboard.

### R10. Record pages

| Page | Shows |
|---|---|
| Project | All fields, stage chip, budget-against-actual bar, Late and Over budget badges, and once Done, how it compares with the target ("Finished on time", "Finished 10 days late"); provider and contact links; timeline; Log activity |
| Chore | Schedule in plain words, assignee, next 5 due dates, overdue count with **Tick**; history (due date, done at, by whom, on time or late), newest first, with undo |
| Provider | Fields, website link; its contacts; its projects with stage and money |
| Person (contact) | Fields, provider link; projects where they're the main contact; timeline; Log activity |
| Person (member) | Fields; projects they own; chores assigned; open follow-ups for them; timeline (activities about them); Log activity |

The timeline shows activities newest first, by `occurred_at`. Each entry shows an icon for its kind, the description, who logged it, when, and its follow-up date and whether it's done. Each entry has **Edit** and **Delete**; stage entries have only Delete.

**Log activity** opens a form with: kind (Note, Call, Email), description, when (defaults to now), and an optional follow-up date with who it's for (defaults to the current member).

### R11. Deleting

Every delete asks first, in a dialog that says what will happen to linked records, with real counts:

| Delete | What happens |
|---|---|
| Provider | "Its 3 contacts stay, without a provider. Its 2 projects stay, without a provider or contact." |
| Provider contact | "Their 4 activities are deleted. 1 project loses its main contact." |
| Household member | Choose who takes over their 2 projects, 5 chores and 1 open follow-up. "Activities about them are deleted. Activities they logged stay, marked Former member." Not allowed for the last member. |
| Project | "Its 7 activities, including follow-ups, are deleted." |
| Chore | "Its history of 40 completions is deleted." |
| Activity | "This can't be undone." |

### R12. Look of the money and dates

- Money: `€1,250` when there are no cents, `€1,250.50` when there are. Figures use JetBrains Mono with tabular numbers. Forms take euros with up to 2 decimals.
- Dates: "18 Dec 2026" in tables. In timelines and My day, relative words for nearby dates ("Today", "Yesterday", "Tomorrow", "In 3 days", "5 days overdue").

### R13. API

JSON REST under `/api`. Changes send `X-Member-Id`. Errors return `{"detail": "..."}` with a fitting status: 400 bad input or member, 404 not found, 409 not allowed (such as deleting the last member).

```
GET    /api/members                          picker list
GET    /api/my-day                           R6 for X-Member-Id
GET    /api/dashboard                        R7
GET|POST          /api/providers             list / create
GET|PATCH|DELETE  /api/providers/{id}        detail (with contacts, projects) / update / delete
GET|POST          /api/people                ?type=member|contact
GET|PATCH|DELETE  /api/people/{id}           DELETE body: {"reassign_to": id} for members
GET|POST          /api/projects
GET|PATCH|DELETE  /api/projects/{id}
PATCH             /api/projects/{id}/move    {stage, position}
GET|POST          /api/chores                list includes next_due, overdue_count, last_done
GET|PATCH|DELETE  /api/chores/{id}           detail includes history and next due dates
POST              /api/chores/{id}/tick      {due_date?}: no date ticks all outstanding
DELETE            /api/chore-completions/{id}  undo
GET|POST          /api/activities            ?person_id= | ?project_id=
PATCH|DELETE      /api/activities/{id}
POST              /api/activities/{id}/done  {done: true|false}
GET               /api/{resource}/{id}/delete-impact   counts for the delete dialog
```

### R14. Sample data

Seeded relative to today:

- **Members:** 4. Two adults, Marc and Laura, and two children, Pau (14) and Nina (10).
- **Providers:** 10 across at least 8 trades, such as a plumber, an electrician, a heating engineer, a builder, a painter, a gardener, an insurer and a DIY shop.
- **Provider contacts:** about 14, most linked to a provider.
- **Projects:** about 20, at every stage:
  - 6 Done over the past 10 months, with actual costs, two of them over budget
  - 2 Dropped
  - at least 2 Late
  - at least 3 open and over budget
  - among the Done projects, some finished on time and at least 2 finished late
  - target dates for open projects spread across the next 4 months, apart from the late ones
  - budgets from €80 to €18,000
- **Chores:** about 14, spread across all 4 members and all three repeat kinds (such as dishes daily, bins on Mon and Thu, change the sheets weekly, pay pocket money monthly). Four weeks of history, mostly on time, some late, and a few overdue now, at least one for each member.
- **Activities:** about 60 on people and projects, logged by all members. They include stage entries that match each project's history, and follow-ups: about 5 overdue, 6 in the next week and 8 already done, shared across all members.

### R15. Quality

- No errors or warnings in the browser console in normal use.
- Every action gives visible feedback: a saved toast, a validation message by the field, or an error toast with the server's message.
- Keyboard: every control can be reached with Tab, dialogs close with Esc and keep focus inside them, and the pipeline supports keyboard dragging.
- Text contrast is at least 4.5:1, and 3:1 for large text and chart marks.
- Loading shows skeletons, not spinners on blank pages. A failed load shows a message with **Retry**.

## Design

### Approach

Light mode, for laptop and desktop screens, following the `brand` skill. The feel is calm, organised and grown-up, sharp enough for the adults and friendly enough for the children. My day is the heart of the app: big, clear targets and quick wins. The dashboard is the showpiece.

The chosen direction is **mockup A, Midnight sidebar** (`docs/mockups/a-midnight.html`). Mockups B and C are kept for reference only, and their dashboards still show the earlier money blocks.

### Layout

- **Sidebar** on the left, 240 px wide, full height: Midnight `#073B4C` with Sea Mist `#CDD8DB` text. The wordmark "Accountable" at the top in Instrument Sans, then the seven sections with icons. The active item has a Sea Green background with Midnight text, as a filled pill, not an edge bar. My day shows a badge with the member's overdue and due-today count.
- **Top bar** inside the page area: the page title on the left, and the current member's avatar, name and **Switch** on the right. No border lines.
- **Content**: page background `#F0F4F5`, white panels with 16 px rounded corners and no outline, separated by space alone, with a very soft shadow at most. Max content width 1440 px, 32 px gutters, a 12-column grid.
- Below 900 px the sidebar collapses to icons. Below 600 px it becomes a top menu button, and tables scroll sideways (concern 10).

### Color

| Token | Value | Use |
|---|---|---|
| `--bg` | `#F0F4F5` | page |
| `--panel` | `#FFFFFF` | panels, cards, dialogs |
| `--ink` | `#073B4C` Midnight | text, icons |
| `--ink-muted` | Midnight at 65% | secondary text |
| `--primary` | `#06D6A0` Sea Green, Midnight text | primary buttons, ticks, active nav |
| `--primary-text` | `#047857` | Sea Green as text on light backgrounds |
| `--secondary` | `#FFC145` Marigold, Midnight text | secondary emphasis |
| `--secondary-text` | `#8A5A00` | Marigold as text on light backgrounds |
| `--tertiary` | `#F78C6B` Coral, Midnight text | third series |
| `--info` | `#118AB2` Cerulean, white text | links, info, fourth series |
| `--alert` | `#EF476F` Raspberry, white text | overdue, late, over budget, delete |
| `--sea-mist` | `#CDD8DB` | sidebar text, dividers inside charts, Dropped |

Darkened text values must be checked for 4.5:1 contrast against white before use.

**Stages:** the open stages follow the brand's order:

| Stage | Color |
|---|---|
| Idea | Sea Green |
| Quoted | Marigold |
| Planned | Coral |
| In progress | Cerulean |
| Done | Midnight |
| Dropped | Sea Mist |

Raspberry is kept for alerts and never used for a stage. Stage chips are filled pills in the stage color, with the brand's text color for it.

**Members:** avatars and member series use the member's color (R2). **Chore stats:** on time Sea Green, late Marigold, overdue Raspberry. **Project status:** on time Sea Green, late Raspberry, no date Sea Mist. **Projects finished:** on time Sea Green, late Marigold, no target date Sea Mist, as for chores done late.

### Type

- Instrument Sans for everything:
  - page titles 28/36 semibold
  - section titles 18/26 semibold
  - body 15/22
  - labels 13/18 medium
- Instrument Serif for one accent only: the date line on My day ("Friday, 18 December"), in italic at 22 px.
- JetBrains Mono with tabular numbers for money, counts, key figures (32 px on dashboard tiles) and dates in tables.
- Load the fonts from Google Fonts with `display=swap`, with system fallbacks. Once loaded, they're cached, and the app still works offline with the fallbacks.

### Components

- **Buttons:**
  - primary: Sea Green with Midnight text
  - secondary: white with Midnight text on a light grey fill
  - danger: Raspberry with white text
  - 10 px radius, 40 px high, and 48 px for ticks on My day
- **Tick button:** a 28 px circle with a Midnight outline at 30%. Clicking fills it Sea Green with a check and a short scale animation, then the row slides into Done today.
- **Badges:** small filled pills, such as "Late" and "Over budget" in Raspberry with white text, and "3 overdue" in Raspberry.
- **Avatar:** a circle in the member's color with initials, 28 px in lists and 40 px in the header.
- **Tables:** no outer border, 48 px rows, a hover tint `#F0F4F5`, sticky header row in muted 13 px labels, and sort arrows by the heading. Row actions show on hover and keyboard focus.
- **Forms:** a centered dialog, 560 px wide, with labels above fields, inline errors in Raspberry text, and Save (primary) and Cancel. Selects with search for people and providers.
- **Toasts:** bottom-right, Midnight with Sea Mist text, auto-hide after 6 s, with Undo where it applies.
- **Confirm dialog:** a title such as "Delete Boiler service?", the impact sentence from R11, and Cancel and **Delete** (danger).
- **Empty states:** one plain sentence and the Add button, with no illustrations needed.

### Screens

**Who's using Accountable?** A centered panel on the page background, the wordmark above it, and a row of large member buttons (96 px avatars, names below). One click, then My day.

**My day.** One column, up to 760 px wide, centered, so it's quick to scan:

- A header with "Marc's day", the serif date line, and three figure chips: overdue (Raspberry when more than 0), due today, done today.
- Then the Overdue, Today, Coming up and Done today panels from R6.
- Rows are 56 px, the tick on the left, with a small kind icon (chore or follow-up), the text and a link to what it's about. The due label on the right in mono.
- When Today is clear, a calm one-line message replaces the list.

**Dashboard.** A 12-column grid:

- Row 1: four key-figure tiles.
- Row 2: chores due (6 columns) and projects due (6). These lists are the main content.
- Row 3: chores this week (6), projects by stage (6).
- Row 4: follow-ups (4), projects finished (4), recent activity (4).
- Charts have direct labels where they fit, light gridlines, tooltips with counts, and no chart borders.
- Projects by stage is one horizontal bar per stage in stage colors, with count labels.

**Pipeline.**

- Six columns, each 280 px, on the page background, scrolling sideways when needed, with the summary bar above.
- Column headers have a stage color dot, the name, the count and mono totals.
- Cards are white, 12 px radius, with:
  - the name in semibold
  - the provider in muted text
  - a row with the budget and actual cost in mono, plus a thin budget-used bar (Sea Green, or Raspberry past 100%)
  - a footer with the target date (the finish date once Done) and the owner avatar
- A dragged card lifts with a shadow, and a placeholder shows where it'll land. Done and Dropped columns are slightly muted.

**Tables.** The page title with the count, a toolbar (search on the left, filters, Add on the right), and the table panel below.

**Record pages.** A header panel with the name, the key chips and badges, and Edit and Delete. Below, two columns: details and linked records on the left (5 columns), the timeline on the right (7 columns) with **Log activity** at its top. The timeline is a vertical list with kind icons in tinted circles (note Cerulean, call Sea Green, email Marigold, stage Midnight), and no connecting rail.

### Words

Plain British-leaning English in short labels, following the brand skill: no jargon and no exclamation marks. Examples:

- "Add project", "Log activity", "Tick", "Done today", "Nothing due today"
- "5 days overdue", "Over budget by €320"
- "Moved from Quoted to Planned by Laura"

Money is always shown with €.

## How the success criteria are met

| Intent criterion | Where |
|---|---|
| 1. One command, network, pick member, My day | R1, R2, R6, R14 |
| 2. My day accurate, one click, survives refresh | R5, R6 |
| 3. CRUD, search, sort, persist, reset | R4, R8, R11, R1 |
| 4. Chore schedule and overdue | R5, R10 |
| 5. People filter, linked records | R8, R10 |
| 6. Pipeline drag, totals, add in column, badges | R9 |
| 7. Timelines, follow-ups on My day and dashboard | R4, R6, R7, R10 |
| 8. Dashboard matches data | R7, tests against seeded and changed data |
| 9. Two browsers, own names | R2, R13; an end-to-end test with two browser contexts |
| 10. Brand, stunning dashboard | Design; no line chart, because it only showed money (R7) |
| 11. Used end to end in a real browser, clean console | R15; a manual pass plus Playwright with a console-error check |
