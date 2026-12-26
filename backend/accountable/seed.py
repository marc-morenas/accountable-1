"""Sample data, relative to the day it's loaded (R14).

Run with `npm run seed`. It erases everything first, in one transaction, and keeps the
database file, so it also works while the app is running.
"""

from datetime import date, datetime, time, timedelta

from sqlalchemy import Connection, delete, insert, table

from accountable import tables as t
from accountable.clock import Clock
from accountable.config import Settings
from accountable.db import create_tables, make_engine
from accountable.people import MEMBER_COLORS
from accountable.projects import POSITION_STEP
from accountable.schedule import Schedule, due_dates

MEMBERS = ("Marc", "Laura", "Pau", "Nina")

# name, trade, phone, website, notes
PROVIDERS = [
    ("Aigua Plumbing", "Plumbing", "+34 934 550 101", "https://aigua-plumbing.example", "Fixed the bathroom leak. Weekend call-outs cost extra."),
    ("Volt Electric", "Electrical", "+34 934 550 102", "https://voltelectric.example", None),
    ("Heating Pro", "Heating", "+34 934 550 103", "https://heatingpro.example", "Yearly boiler service is due every November."),
    ("Costa Building", "Building", "+34 934 550 104", "https://costabuilding.example", "Ask for Joana. She replies fastest by email."),
    ("Bright Walls", "Painting", "+34 934 550 105", None, None),
    ("GreenLeaf Gardens", "Gardening", "+34 934 550 106", "https://greenleaf.example", None),
    ("Roofs & Co", "Roofing", "+34 934 550 107", None, "Only works on dry days."),
    ("Casa Insurance", "Insurance", "+34 934 550 108", "https://casainsurance.example", "Home policy HC-20418, renews in March."),
    ("Handy DIY", "Shop", "+34 934 550 109", "https://handydiy.example", "Returns within 60 days with the receipt."),
    ("Fuster & Sons", "Carpentry", "+34 934 550 110", None, None),
]

# name, job title, provider
CONTACTS = [
    ("Jordi Riba", "Plumber", "Aigua Plumbing"),
    ("Marta Soler", "Office manager", "Aigua Plumbing"),
    ("Pere Volta", "Electrician", "Volt Electric"),
    ("Anna Ferrer", "Heating engineer", "Heating Pro"),
    ("Oriol Mas", "Sales", "Heating Pro"),
    ("Joana Costa", "Site manager", "Costa Building"),
    ("Ramon Costa", "Builder", "Costa Building"),
    ("Clara Pons", "Painter", "Bright Walls"),
    ("Biel Roca", "Gardener", "GreenLeaf Gardens"),
    ("Toni Vidal", "Roofer", "Roofs & Co"),
    ("Silvia Camps", "Claims adviser", "Casa Insurance"),
    ("Enric Fuster", "Carpenter", "Fuster & Sons"),
    ("Montse Prat", "Architect", None),
    ("Lluis Serra", "Neighbour and handyman", None),
]

# name, owner, provider, contact, budget and cost in euros, target in days from today,
# finished in days from today, and the stages it went through with the day it reached each.
PROJECTS = [
    ("Garden shed", "Marc", None, None, 2500, 0, 115, None, [("Idea", -40)]),
    ("Loft insulation", "Marc", "Costa Building", "Ramon Costa", 1800, 0, 95, None, [("Idea", -35)]),
    ("Kids' room shelves", "Pau", None, "Lluis Serra", 80, 0, 60, None, [("Idea", -21)]),
    ("Repaint hallway", "Laura", None, None, 600, 0, None, None, [("Idea", -12)]),
    ("New boiler", "Marc", "Heating Pro", "Anna Ferrer", 4200, 0, 26, None, [("Idea", -50), ("Quoted", -9)]),
    ("Bathroom tiles", "Laura", "Costa Building", "Joana Costa", 4500, 0, 70, None, [("Quoted", -16)]),
    ("Fence repair", "Marc", "GreenLeaf Gardens", "Biel Roca", 1150, 0, 31, None, [("Quoted", -14)]),
    ("Gutter cleaning", "Marc", "Roofs & Co", "Toni Vidal", 250, 660, -10, None, [("Quoted", -45), ("Planned", -25)]),
    ("Replace kitchen tap", "Laura", "Aigua Plumbing", "Jordi Riba", 180, 0, 19, None, [("Planned", -6)]),
    ("Window seals", "Laura", None, None, 3770, 0, 82, None, [("Idea", -60), ("Planned", -18)]),
    ("Kitchen renovation", "Laura", "Costa Building", "Joana Costa", 18000, 11240, 41, None,
     [("Quoted", -95), ("Planned", -70), ("In progress", -30)]),
    ("Rewire upstairs", "Marc", "Volt Electric", "Pere Volta", 4200, 4650, -6, None, [("Planned", -55), ("In progress", -33)]),
    ("Garden irrigation", "Nina", "GreenLeaf Gardens", "Biel Roca", 1600, 1980, 21, None, [("Planned", -38), ("In progress", -11)]),
    ("Living room paint", "Pau", "Bright Walls", "Clara Pons", 800, 450, 14, None, [("In progress", -5)]),
    ("Bike shed", "Pau", "Handy DIY", None, 400, 380, -5, -8, [("In progress", -30), ("Done", -8)]),
    ("Bathroom leak", "Marc", "Aigua Plumbing", "Jordi Riba", 11500, 12130, -39, -29,
     [("Planned", -80), ("In progress", -60), ("Done", -29)]),
    ("Bedroom carpet", "Laura", None, None, 700, 640, None, -93, [("In progress", -110), ("Done", -93)]),
    ("Front door lock", "Nina", "Fuster & Sons", "Enric Fuster", 320, 295, -125, -130, [("In progress", -140), ("Done", -130)]),
    ("Terrace awning", "Laura", "Fuster & Sons", "Enric Fuster", 2100, 2380, -232, -220, [("In progress", -260), ("Done", -220)]),
    ("Spring garden clear-out", "Marc", "GreenLeaf Gardens", "Biel Roca", 450, 420, -284, -285,
     [("In progress", -292), ("Done", -285)]),
    ("Hot tub", "Marc", None, None, 6000, 0, None, None, [("Idea", -150), ("Dropped", -100)]),
    ("Solar panels", "Laura", None, "Montse Prat", 9500, 0, None, None, [("Quoted", -120), ("Dropped", -75)]),
]

# name, assignee, repeat, weekdays (Monday is 0) or day of the month, missed days,
# whether today is already done, notes
CHORES = [
    ("Wash the dishes", "Laura", "daily", None, 0, False, None),
    ("Feed the cat", "Nina", "daily", None, 0, True, "Half a cup, and fresh water."),
    ("Empty the dishwasher", "Nina", "daily", None, 1, False, None),
    ("Walk the dog", "Pau", "daily", None, 0, True, None),
    ("Water the plants", "Marc", "weekly", [2, 5], 1, False, "Not the cactus."),
    ("Take the bins out", "Pau", "weekly", [0, 3], 0, False, "Recycling on Thursdays."),
    ("Tidy the bedroom", "Pau", "weekly", [4], 1, False, None),
    ("Vacuum the living room", "Pau", "weekly", [5], 1, False, None),
    ("Change the sheets", "Laura", "weekly", [6], 1, False, None),
    ("Cook Sunday lunch", "Marc", "weekly", [6], 0, False, None),
    ("Clean the bathroom", "Laura", "weekly", [1, 4], 0, False, None),
    ("Set the table", "Nina", "weekly", [0, 1, 2, 3, 4], 0, False, None),
    ("Pay pocket money", "Marc", "monthly", 1, 0, False, "Pau €20, Nina €10."),
    ("Check the smoke alarms", "Laura", "monthly", 31, 0, False, None),
]

# kind, about, logged by, day and hour, text, and an optional follow-up: day, for, done
ACTIVITIES = [
    # Overdue follow-ups
    ("call", "Gutter cleaning", "Marc", -13, 10, "Ask Roofs & Co why the price went up", (-6, "Marc", False)),
    ("email", "New boiler", "Marc", -8, 9, "Chase Heating Pro for the second boiler quote", (-3, "Marc", False)),
    ("note", "Joana Costa", "Laura", -7, 18, "Chase the tile samples", (-1, "Laura", False)),
    ("note", "Living room paint", "Pau", -4, 17, "Buy masking tape and two rollers", (-2, "Pau", False)),
    ("note", "Garden irrigation", "Nina", -9, 16, "Take photos of the dry corner for Biel", (-4, "Nina", False)),
    # The next seven days
    ("call", "Rewire upstairs", "Marc", -2, 11, "Confirm the extra sockets with Volt Electric", (0, "Marc", False)),
    ("note", "Pere Volta", "Laura", -2, 19, "Confirm the electrician's visit", (1, "Laura", False)),
    ("note", "Living room paint", "Pau", -1, 18, "Pick the paint colour for the living room", (2, "Nina", False)),
    ("email", "Kitchen renovation", "Laura", -1, 9, "Check that Costa Building ordered the tiles", (3, "Laura", False)),
    ("call", "Bike shed", "Pau", -3, 17, "Return the spare bolts to Handy DIY", (5, "Pau", False)),
    ("email", "Silvia Camps", "Marc", -5, 12, "Ask the insurer about the leak claim", (7, "Marc", False)),
    # Follow-ups already done
    ("call", "Jordi Riba", "Marc", -62, 9, "Asked Jordi for a date to open the wall", (-60, "Marc", True)),
    ("email", "Bathroom leak", "Marc", -58, 14, "Sent photos of the damp patch", (-55, "Laura", True)),
    ("note", "Rewire upstairs", "Laura", -34, 20, "Empty the upstairs cupboards before the electrician comes", (-33, "Pau", True)),
    ("call", "Kitchen renovation", "Laura", -31, 10, "Agreed the start date with Joana", (-30, "Laura", True)),
    ("note", "Garden irrigation", "Nina", -20, 16, "Measured the garden. 14 metres to the back fence.", (-18, "Nina", True)),
    ("email", "Clara Pons", "Pau", -15, 15, "Asked Clara which primer to use", (-12, "Pau", True)),
    ("call", "Anna Ferrer", "Marc", -12, 11, "Booked a visit to measure the boiler cupboard", (-10, "Marc", True)),
    ("note", "Bike shed", "Nina", -11, 18, "Borrow the drill from Lluis", (-9, "Nina", True)),
    # Without a follow-up
    ("note", "Kitchen renovation", "Laura", -28, 19, "The old units came out in one day. The floor underneath is level.", None),
    ("call", "Kitchen renovation", "Marc", -17, 13, "Joana says the worktop arrives in three weeks", None),
    ("email", "Joana Costa", "Laura", -22, 9, "Sent Joana the final kitchen plan", None),
    ("note", "New boiler", "Laura", -9, 20, "First quote is in the kitchen drawer", None),
    ("note", "Bathroom tiles", "Laura", -13, 21, "Prefer the matt grey ones", None),
    ("call", "Biel Roca", "Marc", -14, 10, "Biel can repair the fence in one morning", None),
    ("note", "Fence repair", "Nina", -10, 17, "Two more posts are loose by the gate", None),
    ("note", "Garden shed", "Pau", -26, 18, "It has to fit two bikes and the mower", None),
    ("email", "Montse Prat", "Laura", -76, 12, "Told Montse we're leaving the solar panels for now", None),
    ("note", "Window seals", "Laura", -17, 9, "Five windows need new seals, all on the north side", None),
    ("call", "Lluis Serra", "Pau", -20, 19, "Lluis will lend us his long spirit level", None),
    ("note", "Bathroom leak", "Marc", -29, 18, "Dry and repainted. The insurer needs the invoice.", None),
    ("note", "Terrace awning", "Laura", -219, 12, "Guarantee runs for five years", None),
    ("email", "Window seals", "Laura", -16, 11, "Asked two shops for the price of rubber seals", None),
    ("call", "Toni Vidal", "Marc", -24, 9, "Toni needs three dry days in a row", None),
    ("note", "Loft insulation", "Marc", -30, 20, "Measured the loft. 42 square metres.", None),
    ("note", "Kids' room shelves", "Pau", -19, 18, "Three shelves, two at the height Nina can reach", None),
    ("note", "Replace kitchen tap", "Laura", -6, 21, "The old tap drips again. Bowl under it for now.", None),
    ("email", "Enric Fuster", "Nina", -131, 17, "Thanked Enric for coming so quickly", None),
    ("call", "Ramon Costa", "Marc", -33, 12, "Ramon can start the loft after the kitchen", None),
    ("note", "Bedroom carpet", "Laura", -93, 19, "Laid and trimmed. The offcut is in the shed.", None),
    ("call", "Marta Soler", "Laura", -41, 10, "Aigua will send invoices by email from now on", None),
    ("note", "Hot tub", "Marc", -100, 21, "Too expensive to run in winter", None),
]


def _add(conn: Connection, into, created: datetime, **values) -> int:
    row = {"created_at": created, "updated_at": created, **values}
    return conn.execute(insert(into).values(**row)).inserted_primary_key[0]


def seed(conn: Connection, now: datetime) -> None:
    """Erase everything and load the sample data."""
    today = now.date()

    def at(days: int, hour: int = 10, minute: int = 0) -> datetime:
        """That time of day, this many days from today, but never later than now."""
        return min(datetime.combine(today + timedelta(days=days), time(hour, minute)), now)

    def day(days: int | None) -> date | None:
        return None if days is None else today + timedelta(days=days)

    for erased in reversed(t.metadata.sorted_tables):
        conn.execute(delete(erased))
    # Start ids again from 1, so a browser that remembers its member still finds them.
    conn.execute(delete(table("sqlite_sequence")))

    start = at(-300)
    people = {
        name: _add(conn, t.people, start, name=name, type="member", color=color)
        for name, color in zip(MEMBERS, MEMBER_COLORS, strict=True)
    }
    providers = {
        name: _add(conn, t.providers, start, name=name, trade=trade, phone=phone, website=website, notes=notes)
        for name, trade, phone, website, notes in PROVIDERS
    }
    for number, (name, job_title, provider) in enumerate(CONTACTS, start=1):
        people[name] = _add(
            conn, t.people, start,
            name=name,
            type="contact",
            job_title=job_title,
            provider_id=providers.get(provider),
            email=f"{name.lower().replace(' ', '.')}@mail.example",
            phone=f"+34 600 550 {number:03}",
        )

    projects = _seed_projects(conn, people, providers, at, day)
    _seed_chores(conn, people, now, at)
    for kind, about, logged_by, days, hour, text, follow_up in ACTIVITIES:
        subject = {"project_id": projects[about]} if about in projects else {"person_id": people[about]}
        extra = {"follow_up_done": False}
        if follow_up:
            due, person, done = follow_up
            extra = {
                "follow_up_date": day(due),
                "follow_up_for_id": people[person],
                "follow_up_done": done,
                "follow_up_done_at": at(due, 18) if done else None,
            }
        when = at(days, hour)
        _add(conn, t.activities, when, kind=kind, description=text, occurred_at=when, logged_by_id=people[logged_by], **subject, **extra)


def _seed_projects(conn: Connection, people: dict, providers: dict, at, day) -> dict[str, int]:
    projects, cards = {}, {}
    for name, owner, provider, contact, budget, cost, target, finished, history in PROJECTS:
        stage = history[-1][0]
        cards[stage] = cards.get(stage, 0) + 1
        projects[name] = _add(
            conn, t.projects, at(history[0][1]),
            name=name,
            owner_id=people[owner],
            provider_id=providers.get(provider),
            contact_id=people.get(contact),
            stage=stage,
            position=cards[stage] * POSITION_STEP,
            budget_cents=budget * 100,
            actual_cost_cents=cost * 100,
            target_date=day(target),
            finish_date=day(finished),
        )
        for (old, _), (new, reached) in zip(history, history[1:]):
            when = at(reached, 17, 30)
            _add(
                conn, t.activities, when,
                kind="stage",
                project_id=projects[name],
                description=f"Moved from {old} to {new} by {owner}",
                occurred_at=when,
                logged_by_id=people[owner],
                follow_up_done=False,
            )
    return projects


def _seed_chores(conn: Connection, people: dict, now: datetime, at) -> None:
    today = now.date()
    first_day = today - timedelta(days=28)
    yesterday = today - timedelta(days=1)
    for number, (name, assignee, repeat, days, missed, done_today, notes) in enumerate(CHORES):
        weekdays, month_day = (days, None) if repeat == "weekly" else (None, days)
        chore_id = _add(
            conn, t.chores, at(-28, 8),
            name=name,
            assignee_id=people[assignee],
            repeat=repeat,
            weekdays=weekdays,
            month_day=month_day,
            start_date=first_day,
            schedule_from=first_day,
            notes=notes,
        )
        schedule = Schedule(repeat, first_day, tuple(weekdays or ()), month_day)
        past = due_dates(schedule, first_day, yesterday)
        done = past[: len(past) - missed]
        if done_today:
            done.append(today)
        for turn, due in enumerate(done, start=number):
            days_ago = (due - today).days
            # About one in ten is done a day late, and never the most recent ones.
            late = turn % 9 == 4 and days_ago <= -3
            done_at = at(days_ago + 1, 9) if late else at(days_ago, 8 + turn % 11, 7 * turn % 60)
            _add(conn, t.chore_completions, done_at, chore_id=chore_id, due_date=due, done_at=done_at, done_by_id=people[assignee])


def main() -> None:
    settings = Settings.from_env()
    engine = make_engine(settings.db_path)
    create_tables(engine)
    with engine.begin() as conn:
        seed(conn, Clock(settings.now_file).now())
    engine.dispose()
    print(f"Erased everything and loaded the sample data in {settings.db_path}")


if __name__ == "__main__":
    main()
