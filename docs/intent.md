# Intent: the Accountable MVP

## Problem

A family keeps track of its home projects, repairs and daily chores in notes apps, group chats, email threads, a rota on the fridge and people's heads. Follow-ups get lost: nobody calls the plumber back, the quote goes unanswered, the bins don't go out. Nobody can see at a glance what's theirs to do today, what projects are on the go, which providers we use and who to call there, what each project is costing against its budget, or what happened last with a job.

## Proposed outcome

Accountable is a household management system: a home projects and chores tracker that will grow into a full Home OS, including bills, budget and household admin. This first version, the MVP, is a complete projects and chores tracker for one family, running on one computer at home and shared by everyone on the home network. Think of it as a private family organiser that does the everyday essentials really well. It should feel sharp, modern and professional, and be a pleasure to use.

Above all, nothing gets forgotten: every member opens Accountable and sees straight away what's theirs to do today and what's overdue.

### Who's using it

Every member of the family, adults and children alike, opens Accountable in a browser on the home network. There's no sign-in, and everyone can do everything. The first time, and whenever they want to switch, they pick who they are from the list of household members. Accountable remembers the choice in that browser and shows it in the header, and everything they log or tick is recorded as theirs.

### Seven sections

- **My day**, the landing page once you've picked who you are: everything that's yours, overdue first, then due today. Your chores, ticked off with one click, and your follow-ups, marked done with one click. Coming up in the next few days is shown below. It should be clear, calm and quick to clear.
- **Dashboard**: how the household is doing at a glance. Money actually spent month by month, projects finished month by month, the open projects and their total budget, budget against actual spend for projects under way, the projects that are over budget, a funnel showing how many projects, and how much budget, sit at each stage, chores done on time against done late or still overdue this week for each member, recent activity, and the follow-ups that are coming up or overdue for everyone, with who they're for. It should be visually stunning, with at least a line chart, a bar chart and a visual of the pipeline. Which figures each one shows, and how, is the designer's call.
- **Chores**: the household's recurring chores, with each one's assignee, how often it repeats and when it's next due. Open one to see its history of who did it and when.
- **Projects**: the jobs around the home, with each one's stage, owner, budget, actual cost and target date. Open one to see its details and its timeline. A project still open after its target date stands out, and so does a project whose actual cost is over its budget, in the table and on its pipeline card.
- **Pipeline**: the projects as cards on a board, one column per stage. Drag a card to another column to change the project's stage, or within a column to change its place; a card can be dropped anywhere in a column, and it stays where it was dropped. A new project can be added straight into a column, at that stage. The board shows the total budget and actual cost of the projects still open, each column shows its own, and the figures change as soon as a card moves.
- **Providers**: the companies and tradespeople the household deals with, such as the plumber, the electrician, the insurer or the garden centre. Open one to see its contacts and projects.
- **People**: the household's members and the contacts at providers, with a filter by type. Open one to see their provider (for a provider contact), the projects they're on, the chores they're assigned (for a household member) and a timeline of everything that has happened with them.

Every table has a search box, columns you can sort by clicking their headings, a way to add a new record, and edit and delete on each row. That's how we add a new project, a new chore, a new provider or a new person. Deleting asks first, and says what will happen to the records linked to the one being deleted.

From any person or project you can log an activity (a note, call or email) and give it a follow-up date and the household member it's for. A follow-up shows on that member's My day and on the dashboard as a task until it's marked done. Activities can be edited and deleted too. Each activity shows which household member logged it. When a project moves to another stage, including Done or Dropped, an entry such as "Moved from Quoted to Planned by Marc" appears in its timeline and in the dashboard's recent activity by itself.

A chore is due on each day its repeat says. Each time it's due, it shows on its assignee's My day until someone ticks it done. One not ticked on its day stays as overdue until it's done, and the next time it's due still appears on schedule. Ticking records who did it and when; a tick made by mistake can be undone.

### Five kinds of record

- **Provider**: a company or tradesperson the household deals with. Name, website, phone, trade (such as plumbing, electrical, insurance or gardening) and notes. A provider has many contacts and many projects.
- **Person**: someone in or around the household. Name, email, phone and a type (household member or provider contact). A provider contact also has a job title and the provider they belong to. A household member is one of the people you can choose to be when you open Accountable.
- **Project**: a job around the home. Name, the household member who owns it, the provider and the main provider contact it's with (if any), its stage (Idea, Quoted, Planned, In progress, Done or Dropped), its budget and its actual cost in euros, and its target or actual finish date.
- **Chore**: a recurring job in the home. Name, the household member it's assigned to, how often it repeats (every day, every week on chosen days, or every month on a chosen day), the date it starts, and notes. Each time it's done is kept: when it was due, when it was ticked and by whom.
- **Activity**: something that happened, or needs to happen, with a person or project. Type (note, call or email), the person or project it relates to, a description, when it happened and who logged it, and optionally a follow-up date, the household member it's for and whether it's done.

### Sample data

Accountable comes with realistic sample data, so every screen looks alive the first time it starts: a family of two adults and two children, providers across several trades, provider contacts, projects at every stage (including projects finished and dropped over the past months, projects due to finish in the months ahead, a few running late and a few over budget), chores of every repeat kind shared across all four members with a few weeks of history (most done on time, some late, a few still overdue), and activities logged by different members, with some follow-ups due soon and some overdue.

### Look and feel

The look follows Accountable's brand guidelines, which take priority over any general design guidance. The MVP is light mode, designed for a laptop or desktop screen.

## Affected users and systems

- The members of one family, adults and children, sharing the same data from their own browsers on the home network. Each one picks who they are; there are no passwords and no difference in what each can do.
- One computer at home runs Accountable and keeps the data.
- No other systems are involved yet.

## Constraints

- The technology in `docs/TECH_STACK.md`.
- It runs on one computer with one documented command that works on Mac, Linux and Windows, needs no internet connection to use, and can be opened from other computers on the same home network. The documentation says how to find the address to open.
- Every change is kept: it's still there after a browser refresh, every time the app starts it shows every change made before, and a change made by one household member is seen by the others when they refresh.
- One documented command resets the data to the sample data, to start again from scratch.
- Not in the MVP: sign-in, passwords, roles or permissions, including a separate view for children; access from outside the home network; notifications of any kind; a dark mode or a layout for phones; AI features; email, calendar or phone integrations; currencies other than euros; bills, budgets or accounts beyond each project's own budget and cost; who paid for what; chores that rotate between members, points or rewards; reports beyond the dashboard; tags or custom fields; changing the pipeline stages; importing or exporting data.

## Success criteria

1. Someone non-technical can start Accountable with the one documented command, open it in a browser on that computer or another one on the home network, pick who they are and land on their My day, with sample data on every screen.
2. My day shows exactly that member's overdue and due-today chores and follow-ups, overdue first, and nobody else's. Ticking a chore or marking a follow-up done takes one click, removes it from My day and is still done after a refresh.
3. Providers, people (household members and provider contacts), projects and chores can each be added, found by searching, sorted, edited and deleted from their tables, and every change is still there after a refresh and after a restart. Deleting asks first. The reset command brings back the sample data.
4. A chore appears on its assignee's My day on every day its repeat says, daily, weekly on chosen days and monthly. One not ticked stays overdue until done, the next one still appears on schedule, and its history shows who did each one and when.
5. People can be filtered by type, and each record's page shows the records it's linked to.
6. Dragging a project to another column on the pipeline changes its stage, and the projects list shows it. A card dropped anywhere in a column, including higher or lower in its own column, stays there after a refresh. The board's and the columns' budget and actual cost totals change as soon as the card moves. A project added in a column starts at that stage, and late and over-budget projects stand out.
7. An activity or follow-up logged on a person or project appears in its timeline, newest first, showing who logged it, and so does an entry for each change of stage. A follow-up shows on its member's My day and on the dashboard as upcoming or overdue, with who it's for, until it's marked done.
8. The dashboard's figures match the data, and they reflect a project marked done, a change to a project's actual cost, a chore ticked or a new follow-up.
9. Two household members using it from two browsers at once each see the other's changes after a refresh, and each one's activities and ticks are recorded under their own name.
10. Every screen is sharp, modern and professional, and follows the brand. The dashboard is visually stunning, with a line chart, a bar chart and a visual of the pipeline.
11. Before it's called done, someone has used it end to end in a real browser, the way a family member would: every section and every action above, each screen checked by eye, with no errors in the browser's console. Passing tests is necessary, but it isn't enough.

## Open questions

- Sign-in, roles (such as a simpler view for children) and a full record of who changed what are for a later intent.
- A layout for phones is likely the first thing family members will ask for, since My day is most useful in the hand; it's for a later intent, along with reminders or notifications.
- Chores that rotate between members, and points or rewards for children, are for later.
- Bills, subscriptions, a household budget, who paid for what and contract renewals, which turn the tracker into a Home OS, are for later too.
- Making Accountable available outside the home network is for later.
