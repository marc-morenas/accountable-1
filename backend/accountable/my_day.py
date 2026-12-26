"""What one member has to do today (R6)."""

from collections import defaultdict
from datetime import date, datetime, time, timedelta

from sqlalchemy import Connection, select

from accountable import tables as t
from accountable.activities import activity_views, follow_up_row, open_follow_ups
from accountable.chores import chore_states, due_row
from accountable.schedule import due_dates, schedule_of

DAYS_AHEAD = 7


def my_day(conn: Connection, member: dict, today: date) -> dict:
    chores = [c for c in chore_states(conn, today) if c["assignee_id"] == member["id"]]
    follow_ups = open_follow_ups(conn, today, t.activities.c.follow_up_for_id == member["id"])

    items = [{"kind": "chore", **due_row(chore, today)} for chore in chores if chore["outstanding"]]
    items += [{"kind": "follow_up", **row} for row in follow_ups if row["due_date"] <= today]
    items.sort(key=lambda item: item["due_date"])
    overdue = [item for item in items if item["due_date"] < today]
    due_today = [item for item in items if item["due_date"] == today]

    coming_up = _coming_up(chores, follow_ups, today)
    done_today = _done_today(conn, member["id"], today)
    return {
        "member": {key: member[key] for key in ("id", "name", "color")},
        "today": today,
        "counts": {
            "overdue": len(overdue),
            # A daily chore with missed days is listed once, under overdue, but is due today too.
            "due_today": len(due_today) + sum(item.get("due_today", False) for item in overdue),
            "done_today": len(done_today),
            "to_do": len(items),
            "coming_up": sum(len(day["items"]) for day in coming_up),
        },
        "overdue": overdue,
        "today_items": due_today,
        "coming_up": coming_up,
        "done_today": done_today,
    }


def _coming_up(chores: list[dict], follow_ups: list[dict], today: date) -> list[dict]:
    first, last = today + timedelta(days=1), today + timedelta(days=DAYS_AHEAD)
    days: dict[date, list[dict]] = defaultdict(list)
    for chore in chores:
        for due in due_dates(schedule_of(chore), first, last):
            fields = ("name", "repeat", "weekdays", "month_day")
            row = {"kind": "chore", "chore_id": chore["id"], "due_date": due, **{f: chore[f] for f in fields}}
            days[due].append(row)
    for row in follow_ups:
        if first <= row["due_date"] <= last:
            days[row["due_date"]].append({"kind": "follow_up", **row})
    return [{"date": day, "items": days[day]} for day in sorted(days)]


def _done_today(conn: Connection, member_id: int, today: date) -> list[dict]:
    start = datetime.combine(today, time.min)
    end = start + timedelta(days=1)
    c, a = t.chore_completions.c, t.activities.c

    # One tick can complete several days. It's one row, and one undo.
    ticks: dict[tuple, dict] = {}
    query = (
        select(c.id, c.chore_id, c.done_at, t.chores.c.name)
        .join(t.chores, c.chore_id == t.chores.c.id)
        .where(c.done_by_id == member_id, c.done_at >= start, c.done_at < end)
        .order_by(c.id)
    )
    for row in conn.execute(query):
        tick = ticks.setdefault(
            (row.chore_id, row.done_at),
            {"kind": "chore", "chore_id": row.chore_id, "name": row.name, "done_at": row.done_at, "completion_ids": []},
        )
        tick["completion_ids"].append(row.id)

    finished = activity_views(
        conn, a.follow_up_for_id == member_id, a.follow_up_done_at >= start, a.follow_up_done_at < end
    )
    items = list(ticks.values())
    items += [
        {"kind": "follow_up", **follow_up_row(view, today), "done_at": view["follow_up_done_at"]} for view in finished
    ]
    return sorted(items, key=lambda item: item["done_at"], reverse=True)
