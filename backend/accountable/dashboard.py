"""What's on time and what's due, for the whole household (R7). No money anywhere."""

from collections import Counter
from datetime import date, timedelta

from sqlalchemy import Connection, select

from accountable import tables as t
from accountable.activities import activity_views, open_follow_ups
from accountable.chores import chore_states, due_row
from accountable.people import members
from accountable.projects import STAGES, finish_status, is_late, is_on_time, is_open, project_views

DAYS_AHEAD = 30
FOLLOW_UP_DAYS = 7
MONTHS = 12
RECENT = 10


def dashboard(conn: Connection, today: date) -> dict:
    chores = chore_states(conn, today)
    due = sorted(
        (due_row(chore, today) for chore in chores if chore["outstanding"]),
        key=lambda row: (row["due_date"], row["chore_id"]),
    )
    overdue = [row for row in due if row["overdue_count"]]

    projects = project_views(conn, today)
    open_projects = [p for p in projects if is_open(p)]
    dated = sorted((p for p in open_projects if p["target_date"]), key=lambda p: (p["target_date"], p["id"]))
    late = [p for p in dated if is_late(p, today)]
    on_time = [p for p in dated if is_on_time(p, today)]
    last_day = today + timedelta(days=DAYS_AHEAD)
    stages = Counter(p["stage"] for p in projects)

    return {
        "today": today,
        "tiles": {
            "chores_due_today": sum(row["due_today"] for row in due),
            "overdue_chores": len(overdue),
            "oldest_overdue_days": max((row["days_overdue"] for row in overdue), default=0),
            "projects_on_time": len(on_time),
            "open_projects": len(open_projects),
            "projects_without_date": len(open_projects) - len(dated),
            "late_projects": len(late),
        },
        "chores_due": due,
        "late_projects": [_project_row(p, today) for p in late],
        "upcoming_projects": [_project_row(p, today) for p in on_time if p["target_date"] <= last_day],
        "chores_this_week": _chores_this_week(conn, chores, today),
        "projects_by_stage": [{"stage": stage, "count": stages[stage]} for stage in STAGES if stage != "Dropped"],
        "follow_ups": open_follow_ups(
            conn, today, t.activities.c.follow_up_date <= today + timedelta(days=FOLLOW_UP_DAYS)
        ),
        "projects_finished": _projects_finished(projects, today),
        "recent": _recent(conn),
    }


def _project_row(project: dict, today: date) -> dict:
    fields = ("id", "name", "owner", "provider_name", "stage", "target_date")
    return {**{field: project[field] for field in fields}, "days_left": (project["target_date"] - today).days}


def _chores_this_week(conn: Connection, chores: list[dict], today: date) -> list[dict]:
    """Chores due from Monday up to today, by who they're assigned to, not by who ticked them."""
    monday = today - timedelta(days=today.weekday())
    counts = {
        member["id"]: {"member": member, "on_time": 0, "late": 0, "overdue": 0} for member in members(conn)
    }
    c = t.chore_completions.c
    query = (
        select(c.due_date, c.done_at, t.chores.c.assignee_id)
        .join(t.chores, c.chore_id == t.chores.c.id)
        .where(c.due_date >= monday, c.due_date <= today)
    )
    for row in conn.execute(query):
        counts[row.assignee_id]["on_time" if row.done_at.date() <= row.due_date else "late"] += 1
    for chore in chores:
        counts[chore["assignee_id"]]["overdue"] += sum(monday <= day < today for day in chore["outstanding"])
    return list(counts.values())


def _projects_finished(projects: list[dict], today: date) -> list[dict]:
    this_month = today.year * 12 + today.month - 1
    months = {
        f"{n // 12}-{n % 12 + 1:02}": {"on_time": 0, "late": 0, "no_target": 0}
        for n in range(this_month - MONTHS + 1, this_month + 1)
    }
    for project in projects:
        month = project["finish_date"] and project["finish_date"].strftime("%Y-%m")
        if month in months:
            months[month][finish_status(project) or "no_target"] += 1
    return [{"month": month, **counts} for month, counts in months.items()]


def _recent(conn: Connection) -> list[dict]:
    """The latest activities and chore ticks together, newest first."""
    entries = [
        {
            "kind": view["kind"],
            "text": view["description"],
            "about": view["about"],
            "by": view["logged_by"],
            "at": view["occurred_at"],
        }
        for view in activity_views(conn)[:RECENT]
    ]
    by_id = {member["id"]: member for member in members(conn)}
    c = t.chore_completions.c
    # One tick can complete several days, but it's one thing that someone did.
    ticks = (
        select(c.chore_id, c.done_at, c.done_by_id, t.chores.c.name)
        .join(t.chores, c.chore_id == t.chores.c.id)
        .distinct()
        .order_by(c.done_at.desc(), c.chore_id)
        .limit(RECENT)
    )
    entries += [
        {
            "kind": "chore",
            "text": f"Ticked {row.name}",
            "about": {"type": "chore", "id": row.chore_id, "name": row.name},
            "by": by_id.get(row.done_by_id),
            "at": row.done_at,
        }
        for row in conn.execute(ticks)
    ]
    return sorted(entries, key=lambda entry: entry["at"], reverse=True)[:RECENT]
