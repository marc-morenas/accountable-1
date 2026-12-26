"""Chores: what's outstanding, ticking, undoing and changing the schedule (R5)."""

from collections import defaultdict
from datetime import date, datetime

from sqlalchemy import Connection, delete, select
from sqlalchemy.dialects.sqlite import insert

from accountable import tables as t
from accountable.db import add, change, get
from accountable.errors import bad_request, not_allowed, not_found
from accountable.people import member_map, require_member
from accountable.schedule import is_due, next_due_dates, outstanding, overdue, schedule_of

SCHEDULE_FIELDS = ("repeat", "weekdays", "month_day", "start_date")


def chore_states(conn: Connection, today: date, chore_id: int | None = None) -> list[dict]:
    """Chores with everything worked out from their schedule and completions."""
    chores = select(t.chores).order_by(t.chores.c.id)
    completions = select(t.chore_completions)
    if chore_id is not None:
        chores = chores.where(t.chores.c.id == chore_id)
        completions = completions.where(t.chore_completions.c.chore_id == chore_id)

    done_at: dict[int, dict[date, datetime]] = defaultdict(dict)
    for row in conn.execute(completions).mappings():
        done_at[row["chore_id"]][row["due_date"]] = row["done_at"]
    members = member_map(conn)

    states = []
    for chore in conn.execute(chores).mappings():
        done = done_at[chore["id"]]
        schedule = schedule_of(chore)
        open_dates = outstanding(schedule, done, today)
        states.append(
            {
                **chore,
                "assignee": members[chore["assignee_id"]],
                "outstanding": open_dates,
                "overdue_count": len(overdue(open_dates, today)),
                "due_today": today in open_dates,
                "next_due": next_due_dates(schedule, done, today, 1)[0],
                "last_done": max(done.values(), default=None),
            }
        )
    return states


def due_row(state: dict, today: date) -> dict:
    """One row for a chore on My day and the dashboard, however many days are outstanding."""
    return {
        "chore_id": state["id"],
        "name": state["name"],
        "repeat": state["repeat"],
        "weekdays": state["weekdays"],
        "month_day": state["month_day"],
        "assignee": state["assignee"],
        "due_date": state["outstanding"][0],
        "days_overdue": (today - state["outstanding"][0]).days,
        "overdue_count": state["overdue_count"],
        "due_today": state["due_today"],
    }


def completion_view(completion: dict) -> dict:
    return {
        "id": completion["id"],
        "due_date": completion["due_date"],
        "done_at": completion["done_at"],
        "on_time": completion["done_at"].date() <= completion["due_date"],
    }


def tick(
    conn: Connection, chore_id: int, member_id: int, now: datetime, due_date: date | None = None
) -> list[dict]:
    """Mark one day done, or every outstanding day if none is given.

    Returns the completions this tick made, so that undo can remove exactly those.
    """
    chore = get(conn, t.chores, chore_id, "chore")
    today = now.date()
    table = t.chore_completions
    done = set(conn.scalars(select(table.c.due_date).where(table.c.chore_id == chore_id)))

    if due_date is None:
        dates = outstanding(schedule_of(chore), done, today)
    elif due_date in done:
        dates = []
    elif due_date > today:
        raise not_allowed("Upcoming chores can't be ticked yet.")
    elif not is_due(schedule_of(chore), due_date):
        raise bad_request("This chore isn't due on that day.")
    else:
        dates = [due_date]

    made = []
    for day in dates:
        row = {
            "chore_id": chore_id,
            "due_date": day,
            "done_at": now,
            "done_by_id": member_id,
            "created_at": now,
            "updated_at": now,
        }
        # If someone else ticked the same day a moment ago, theirs stands.
        query = insert(table).values(row).on_conflict_do_nothing().returning(table.c.id)
        completion_id = conn.scalar(query)
        if completion_id is not None:
            made.append(completion_view({"id": completion_id, **row}))
    return made


def undo(conn: Connection, completion_id: int) -> None:
    table = t.chore_completions
    if conn.execute(delete(table).where(table.c.id == completion_id)).rowcount == 0:
        raise not_found("tick")


def create_chore(conn: Connection, values: dict, now: datetime) -> int:
    require_member(conn, values["assignee_id"])
    start = values.get("start_date") or now.date()
    return add(conn, t.chores, {**values, "start_date": start, "schedule_from": start}, now)


def update_chore(conn: Connection, chore_id: int, changes: dict, now: datetime) -> None:
    chore = get(conn, t.chores, chore_id, "chore")
    if "assignee_id" in changes:
        require_member(conn, changes["assignee_id"])
    merged = {**chore, **changes}
    values = dict(changes)
    if any(merged[field] != chore[field] for field in SCHEDULE_FIELDS):
        # A new schedule applies from today, or later if it hasn't started yet.
        values["schedule_from"] = max(now.date(), merged["start_date"])
    change(conn, t.chores, chore_id, values, now)
