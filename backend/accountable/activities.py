"""Notes, calls, emails, stage entries and their follow-ups (R4)."""

from datetime import date, datetime

from sqlalchemy import ColumnElement, Connection, select

from accountable import tables as t
from accountable.db import add, change, get, get_linked
from accountable.errors import bad_request, not_allowed
from accountable.people import member_map, require_member


def activity_views(conn: Connection, *where: ColumnElement[bool]) -> list[dict]:
    """Activities with the names of what they're about and who's involved, newest first."""
    query = (
        select(t.activities, t.people.c.name.label("person_name"), t.projects.c.name.label("project_name"))
        .outerjoin(t.people, t.activities.c.person_id == t.people.c.id)
        .outerjoin(t.projects, t.activities.c.project_id == t.projects.c.id)
        .where(*where)
        .order_by(t.activities.c.occurred_at.desc(), t.activities.c.id.desc())
    )
    members = member_map(conn)
    views = []
    for row in conn.execute(query).mappings():
        view = dict(row)
        about = "person" if view["person_id"] else "project"
        view["about"] = {"type": about, "id": view[f"{about}_id"], "name": view[f"{about}_name"]}
        del view["person_name"], view["project_name"]
        view["logged_by"] = members.get(view["logged_by_id"])
        view["follow_up_for"] = members.get(view["follow_up_for_id"])
        views.append(view)
    return views


def open_follow_ups(conn: Connection, today: date, *where: ColumnElement[bool]) -> list[dict]:
    """Follow-ups still to do, oldest first, as rows for My day and the dashboard."""
    a = t.activities.c
    views = activity_views(conn, a.follow_up_date.is_not(None), a.follow_up_done.is_(False), *where)
    rows = [follow_up_row(view, today) for view in views]
    return sorted(rows, key=lambda row: (row["due_date"], row["activity_id"]))


def follow_up_row(activity: dict, today: date) -> dict:
    return {
        "activity_id": activity["id"],
        "description": activity["description"],
        "about": activity["about"],
        "for": activity["follow_up_for"],
        "due_date": activity["follow_up_date"],
        "days_overdue": (today - activity["follow_up_date"]).days,
    }


def create_activity(conn: Connection, values: dict, member_id: int, now: datetime) -> int:
    if values["person_id"] is not None:
        get_linked(conn, t.people, values["person_id"], "person")
    else:
        get_linked(conn, t.projects, values["project_id"], "project")
    if values["follow_up_date"] is not None:
        values = {**values, "follow_up_for_id": values["follow_up_for_id"] or member_id}
        require_member(conn, values["follow_up_for_id"])
    return add(conn, t.activities, {**values, "logged_by_id": member_id, "follow_up_done": False}, now)


def update_activity(conn: Connection, activity: dict, values: dict, now: datetime) -> None:
    if any(values[link] != activity[link] for link in ("person_id", "project_id")):
        raise bad_request("An activity stays with the person or project it was logged on.")
    if values["follow_up_date"] is None:
        values = {**values, "follow_up_done": False, "follow_up_done_at": None}
    elif values["follow_up_for_id"] is not None:
        require_member(conn, values["follow_up_for_id"])
    elif activity["follow_up_date"] is None or activity["follow_up_for_id"] is not None:
        # Only a former member's old follow-up may stay without anyone.
        raise bad_request("Choose who the follow-up is for.")
    change(conn, t.activities, activity["id"], values, now)


def set_done(conn: Connection, activity_id: int, done: bool, now: datetime) -> None:
    activity = get(conn, t.activities, activity_id, "activity")
    if activity["follow_up_date"] is None:
        raise not_allowed("This activity has no follow-up.")
    if activity["follow_up_done"] != done:
        values = {"follow_up_done": done, "follow_up_done_at": now if done else None}
        change(conn, t.activities, activity_id, values, now)
