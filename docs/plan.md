# Plan: the Accountable MVP

This plan builds `docs/spec.md`, using the stack in `docs/TECH_STACK.md`, the `brand` skill and mockup A (`docs/mockups/a-midnight.html`). R1 to R15 are the spec's requirements. Where `docs/intent.md` and the spec differ, the spec wins: the dashboard shows no money and has no line chart (Marco, 25 December 2026).

The plan follows the proposed answers to the spec's concerns. Nothing is built yet, so almost every file below is new.

## Files that change

### Repo root

| File | Change | Purpose |
|---|---|---|
| `package.json`, `package-lock.json` | New | `dev`, `test` and `seed` scripts; `frontend/` as an npm workspace |
| `pyproject.toml`, `uv.lock` | New | Python 3.12, FastAPI, Uvicorn, SQLAlchemy; pytest and HTTPX for tests |
| `playwright.config.ts` | New | Starts the app on its own ports and database; uses the installed Chrome |
| `docs/STATUS.md` | Edit | After each phase; run, network, reset and no-password notes |

`README.md`, `docs/intent.md`, `docs/TECH_STACK.md` and the mockups don't change. `.gitignore` already covers the database, `node_modules` and test output. `docs/spec.md` changes only if you change one of the decisions under Risks.

### Backend: `backend/`

| File | Purpose |
|---|---|
| `accountable/main.py` | The app, its startup (create and seed an empty database) and error format |
| `accountable/config.py` | Database path, port and a test-only "today" |
| `accountable/db.py` | Engine, one transaction per request, foreign keys switched on |
| `accountable/tables.py` | The six tables: providers, people, projects, chores, chore completions, activities |
| `accountable/schemas.py` | Request and response shapes, with the R4 field rules |
| `accountable/clock.py` | The only source of "today" and "now" |
| `accountable/schedule.py` | Due dates, outstanding, overdue and next due (R5); no database access |
| `accountable/projects.py` | Late, finished on time or late, over budget, moves, positions, the finish-date rules and stage entries (R4, R9) |
| `accountable/chores.py` | Tick, undo and schedule changes (R5) |
| `accountable/deletion.py` | Counts for the dialog, and the delete itself (R11) |
| `accountable/my_day.py`, `accountable/dashboard.py` | The two summary queries (R6, R7) |
| `accountable/seed.py` | Sample data relative to today (R14), and the `npm run seed` entry point |
| `accountable/routes/` | One file each for members, providers, people, projects, chores, activities, my day and dashboard (R13) |
| `tests/` | One test file per module above, plus API tests |

### Frontend: `frontend/`

| File or folder | Purpose |
|---|---|
| `index.html`, `vite.config.ts`, `tsconfig.json`, `package.json` | Setup; port 5173 open to the network; `/api` proxy |
| `src/main.ts`, `src/App.vue`, `src/router.ts` | Start-up and the R3 addresses |
| `src/theme.css` | Color, type and spacing tokens from the spec |
| `src/api/` | Fetch client that sends `X-Member-Id`, response types, one query file per resource |
| `src/lib/` | Money, dates, repeats in plain words, pipeline ordering and totals |
| `src/member/` | Who's using Accountable?, the saved choice, Switch |
| `src/layout/` | Sidebar, top bar, page frame |
| `src/components/` | Button, tick, badge, avatar, dialog, confirm, toast, form fields, data table, timeline, empty, loading and error states |
| `src/pages/` | One folder each for my day, dashboard, chores, projects, pipeline, providers and people |

Unit tests sit beside the files they cover, as `*.test.ts`. Components are Vue single-file components with `<script setup lang="ts">`.

### End to end: `e2e/`

One file per journey listed under Proof, plus `fixtures.ts`, which resets the test database and fails a test on any console error or warning.

### Libraries

| Need | Choice |
|---|---|
| Addresses, server data | Vue Router, TanStack Query for Vue |
| Tables | TanStack Table for Vue |
| Charts | Apache ECharts through `vue-echarts`, drawn as SVG |
| Drag and drop | `@dnd-kit/vue`: dnd kit's official Vue version, with sorting and keyboard dragging. Still at 0.x, so it's tried out in phase 1 |
| Dialogs, menus, selects | Reka UI |
| Forms | TanStack Form for Vue, with Zod |
| Toasts, icons | `vue-sonner`, `@lucide/vue` |
| Component tests, type checks | Vue Test Utils with Vitest; `vue-tsc` with TypeScript 6 |
| Styles | Tailwind CSS, using the tokens in `theme.css` |
| Fonts | Fontsource packages, so fonts work offline (decision 1 under Risks) |

## Order of work

Each phase ends with something that runs, passing tests and an updated `docs/STATUS.md`. Tests are written before the code they cover.

### Phase 1: Skeleton

1. Root scripts, the backend with one endpoint, and the frontend showing its result through the proxy.
2. All three test runners working under `npm test`, on a separate database and separate ports.
3. A drag-and-drop trial: six columns that scroll sideways, moved by mouse, keyboard and Playwright. Keep `@dnd-kit/vue` or switch to the fallback under Risks now.

**Done when:** `npm run dev` opens on this computer and on a second one, and `npm test` passes with one test of each kind.

### Phase 2: Data and rules

1. Tables, clock and field rules.
2. The chore schedule, then tick, undo and schedule changes.
3. Project rules: late, finished on time or late, over budget, move, target and finish dates, and stage entries.
4. Sample data and `npm run seed`.

**Done when:** the backend rules in Proof pass, and a fresh start creates sample data that meets every count in R14.

### Phase 3: API

1. Members, and the `X-Member-Id` check on every change.
2. Create, read, update and delete for providers, people, projects, chores and activities.
3. Delete counts and member handover, in one transaction.
4. My day and dashboard endpoints.

**Done when:** every endpoint in R13 has a test for success and for each error it can return.

### Phase 4: App frame, picker and My day

1. Theme, sidebar, top bar and shared components, matched to mockup A.
2. Who's using Accountable? and Switch.
3. My day: tick, follow-up done, undo, coming up, done today and the sidebar badge.

**Done when:** a member can pick their name, clear their day, refresh and find it still cleared. This is the first version the family can try.

### Phase 5: Tables, forms and record pages

1. The shared table, form and delete dialog, proven on Providers.
2. People, Projects and Chores, reusing them.
3. The four record pages, the timeline and Log activity.

**Done when:** every record can be added, found, sorted, edited and deleted, and linked records show on each page.

### Phase 6: Pipeline

1. The board, cards, badges and totals.
2. Dragging, with instant totals and a rollback if the save fails.
3. Add project within a column.

**Done when:** a card stays where it was dropped after a refresh, and its stage change appears in the project's timeline.

### Phase 7: Dashboard

1. Four tiles, chores due and projects due.
2. Chores this week, projects by stage and projects finished.
3. Follow-ups and recent activity.

**Done when:** every figure matches the test data, no money field is returned, and the screen matches mockup A by eye.

### Phase 8: Finish

1. Loading, empty and error states, keyboard use, contrast and narrow screens.
2. The full end-to-end run, then the manual pass under Proof.
3. Run instructions in `docs/STATUS.md`, tried from a clean checkout.

**Done when:** all 11 success criteria are checked off, with criteria 8 and 10 read as the spec amends them.

Phases 1 to 4 run in order. Phases 5, 6 and 7 each need only phase 4, except that the pipeline reuses the project form from phase 5. If the build has to shrink, concern 11 says Chores goes first, and My day keeps only follow-ups.

## Risks

### Decisions the spec leaves open

The plan uses the answer shown unless you change it.

| # | Gap | Answer used |
|---|---|---|
| 1 | The spec loads fonts from Google; the app must work offline | Bundle the same fonts with the app |
| 2 | A daily chore can be both overdue and due today | My day and the dashboard list it once, under Overdue. The "due today" counts still include it |
| 3 | Editing a repeat moves `schedule_from` to today, even if the chore starts next month | Use the later of today and the start date |
| 4 | Dragging a project out of Done by mistake clears its finish date (R4) | Dragging it back sets today; the original date has to be typed in again |
| 5 | One tick can complete several overdue days, but undo removes one completion per call | The tick returns every completion it made, and the toast's Undo removes them all |
| 6 | A stage can also change through the edit form | Same rules as a drag: stage entry, finish date set or cleared, bottom of the new column |

### What could go wrong

| Risk | How the plan handles it |
|---|---|
| **Schedule mistakes** (month ends, leap years, midnight). My day, chores and the dashboard all depend on them | One module with no database access, tested first; "today" comes from one place |
| **The browser and server disagree on the date** | The server sends its date with each response, and the browser uses it for "Today" and "5 days overdue" |
| **Drag and drop** is the hardest part to build and to test | Trial in phase 1; ordering and totals kept as plain functions with their own tests |
| **`@dnd-kit/vue` is new and at 0.x**, so it may have bugs or change | Lock its version and use it only in the pipeline folder. Fallback: VueDraggable Plus, plus our own keyboard moves, because SortableJS has none |
| **`vue-tsc` fails with TypeScript 7** (tried 25 December 2026: 3.4.4 with 7.1.2) | Use TypeScript 6, which worked in the same trial; move to 7 when `vue-tsc` supports it |
| **Dashboard figures drift** from other screens | Late, on time and overdue are each defined once in the backend and reused |
| **Tests that pass only on some days**, because sample dates move | Tests fix "today"; "chores this week" is tested on a Monday and a Sunday |
| **Losing real family data** | Tests can't open the real file; `npm run seed` says that it erases everything. There's no backup in the MVP |
| **Later database changes** | The MVP has no migrations. Add them before the first change after the family starts using it |
| **Resetting while the app runs**, which can fail on Windows if the file is deleted | Seed clears and refills the tables in one transaction and keeps the file |
| **Two people saving at once** | Short transactions and a wait on a locked database; the last save wins (concern 9) |
| **Other computers can't connect**, usually because of a firewall | Tested on a second computer in phase 1; steps in `docs/STATUS.md` |
| **Anyone on the Wi-Fi can change everything** | Accepted for the MVP (concern 1) and stated in the run instructions |
| **SQLite needs one raw setting** for foreign keys, and the stack says no raw SQL | One line in `db.py`, the only exception |
| **New major library versions** (such as TanStack Table 9 and Vue Router 5) differ from older examples | Lock versions in phase 1 and follow each library's current documentation |

## Proof

`npm test` runs everything here except the manual pass.

### Backend unit tests (pytest)

| Area | Tests |
|---|---|
| Schedule | Daily, weekly on several days, monthly; the 31st in a 30-day month and in February, leap years included; nothing due before the start date; next 5 due dates |
| Overdue | Due today isn't overdue; yesterday is; a missed day stays while the next still appears |
| Tick | From My day completes every outstanding day; from the chore page completes one; an upcoming day is refused; ticking twice keeps one completion; on time and late; undo restores each day |
| Schedule edits | Old overdue days cleared; history kept; future start date respected; reassigning moves overdue days |
| Projects | Late and over budget at their exact limits: due today, cost equal to budget, zero budget; Done never Late, but can be over budget; finished on the target date is on time, a day after is late, no target is neither |
| Moves | Top, middle, bottom, empty column and same column; renumbering keeps the order; one stage entry per stage change, none for a reorder |
| Finish date | Set to today on becoming Done by drag, edit or creation; target date unchanged; can be corrected; future date refused; cleared on leaving Done; a reorder within Done keeps it |
| Field rules | Required fields; contact must belong to the provider; exactly one of person or project; follow-up needs a member; stage entries can't be edited; person type can't change |
| Deletion | Each row of the R11 table, with counts that match what happens; handover to another member; last member refused; a failure changes nothing |
| My day | Only that member's items; order; one row per chore; 7-day limit; done today |
| Dashboard | Each figure against a small hand-counted data set; projects without a target date; finished on time, late and no target in the right month; empty months as zero; Monday and Sunday; no money field in the response |
| API | 400 without a valid member on every change; 404; 409; changes recorded under the right member |
| Sample data | Every count in R14; same result on any weekday and at a month end; seeding twice gives one set |
| Storage | Data survives a restart; an existing database isn't reseeded |

### Frontend unit tests (Vitest)

| Area | Tests |
|---|---|
| Money | `€1,250`, `€1,250.50`, zero; typed euros to cents without rounding errors; more than 2 decimals refused |
| Dates and repeats | Today, Yesterday, Tomorrow, In 3 days, 5 days overdue; "Weekly on Mon, Thu"; "Monthly on the 1st" |
| Pipeline | New order after a drop anywhere; column and board totals; rollback |
| Table | Search ignores case; three-step sort; empty values sorted last; filters; count; empty state |
| Forms | Messages by the field; contact list follows the provider; weekday and month-day fields follow the repeat; typed values kept if a save fails |
| Member | Picker shown when none is saved or the saved one was deleted; the header sent with requests |
| My day | Row moves on tick; Undo returns it; row returns if the save fails; "Nothing due today" |
| Dashboard | Each block with data and with none; no € in any figure or chart |

### End-to-end tests (Playwright, installed Chrome)

Each test starts from fresh sample data on a fixed date and fails on any console error or warning.

| Journey | Checks | Criteria |
|---|---|---|
| First visit | Pick a member, land on My day, open all seven sections with data; refresh keeps the member; Switch | 1 |
| Clear my day | Tick an overdue chore and a follow-up, refresh, still done; Undo; another member's items never shown | 2, 4 |
| Manage records | For providers, people, projects and chores: add, search, sort, edit, delete with its warning, refresh | 3, 5 |
| Restart and reset | Changes survive a restart; the reset brings back the sample data | 3 |
| Chore over several days | Move the date on: missed days build up, the next still appears, history shows who and when | 4 |
| Linked records | People filter; provider, contact, member and project pages show their links | 5 |
| Delete a member | Hand over their records; "Former member" shown; deleting yourself returns to the picker | 3, 5 |
| Pipeline | Drag to another column and within one, by mouse and by keyboard; totals change at once; order and stage survive a refresh; a card dropped in Done shows today as its finish date; add in a column; failed save puts the card back | 6 |
| Timeline | Log a call with a follow-up; see it on the timeline, the member's My day and the dashboard; mark it done | 7 |
| Dashboard | Figures change after a late project is marked done (it leaves Late projects and counts as finished late this month), a chore is ticked and a follow-up is added; tick from the dashboard; no money shown | 8, 10 |
| Two people | Two browsers with different members; each sees the other's changes after a refresh, under the right name | 9 |
| Server unavailable | An error with Retry, which then works | R15 |
| Accessibility | Automated check of every screen; keyboard-only use of a form and a dialog | R15 |

### Manual pass before calling it done

Criterion 11 needs a person or agent using the real app in a browser:

- Start from a clean checkout with the documented steps, on Mac. Windows and Linux are unproven until someone runs it there.
- Open it from a second computer on the home network, and My day on a phone.
- Use every section and every action, with the console open.
- Compare each screen with mockup A, the spec and the `brand` skill.
- Turn the internet off, restart, and check that everything still works.
- Record the result, with anything skipped, in `docs/STATUS.md`.
