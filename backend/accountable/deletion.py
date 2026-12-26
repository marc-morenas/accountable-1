"""Deleting records (R11): counts for the dialog, then the delete itself.

Foreign keys do the simple part: activities and completions go with their record, and other
links are cleared. What a foreign key can't do is written out here.
"""

from sqlalchemy import ColumnElement, Connection, Table, and_, delete, func, or_, select, update

from accountable import tables as t
from accountable.db import get
from accountable.errors import bad_request, not_allowed
from accountable.people import require_member


def _count(conn: Connection, table: Table, where: ColumnElement[bool]) -> int:
    return conn.scalar(select(func.count()).select_from(table).where(where))


def _delete_row(conn: Connection, table: Table, record_id: int) -> None:
    conn.execute(delete(table).where(table.c.id == record_id))


def _follow_ups_to_hand_over(person_id: int) -> ColumnElement[bool]:
    """Their open follow-ups, except those about themselves, which are deleted with them."""
    a = t.activities.c
    return and_(
        a.follow_up_for_id == person_id,
        a.follow_up_date.is_not(None),
        a.follow_up_done.is_(False),
        or_(a.person_id.is_(None), a.person_id != person_id),
    )


def provider_impact(conn: Connection, provider_id: int) -> dict:
    get(conn, t.providers, provider_id, "provider")
    return {
        "contacts": _count(conn, t.people, t.people.c.provider_id == provider_id),
        "projects": _count(conn, t.projects, t.projects.c.provider_id == provider_id),
    }


def person_impact(conn: Connection, person_id: int) -> dict:
    person = get(conn, t.people, person_id, "person")
    activities = _count(conn, t.activities, t.activities.c.person_id == person_id)
    if person["type"] == "contact":
        projects = _count(conn, t.projects, t.projects.c.contact_id == person_id)
        return {"type": "contact", "activities": activities, "projects": projects}
    return {
        "type": "member",
        "projects": _count(conn, t.projects, t.projects.c.owner_id == person_id),
        "chores": _count(conn, t.chores, t.chores.c.assignee_id == person_id),
        "follow_ups": _count(conn, t.activities, _follow_ups_to_hand_over(person_id)),
        "activities": activities,
        "last_member": _count(conn, t.people, t.people.c.type == "member") == 1,
    }


def project_impact(conn: Connection, project_id: int) -> dict:
    get(conn, t.projects, project_id, "project")
    return {"activities": _count(conn, t.activities, t.activities.c.project_id == project_id)}


def chore_impact(conn: Connection, chore_id: int) -> dict:
    get(conn, t.chores, chore_id, "chore")
    return {"completions": _count(conn, t.chore_completions, t.chore_completions.c.chore_id == chore_id)}


def activity_impact(conn: Connection, activity_id: int) -> dict:
    get(conn, t.activities, activity_id, "activity")
    return {}


def delete_provider(conn: Connection, provider_id: int) -> None:
    get(conn, t.providers, provider_id, "provider")
    # The contact worked for the provider, so the project loses both.
    projects = update(t.projects).where(t.projects.c.provider_id == provider_id)
    conn.execute(projects.values(provider_id=None, contact_id=None))
    _delete_row(conn, t.providers, provider_id)


def delete_person(conn: Connection, person_id: int, reassign_to: int | None) -> None:
    impact = person_impact(conn, person_id)
    if impact["type"] == "member":
        if impact["last_member"]:
            raise not_allowed("The last household member can't be deleted.")
        if impact["projects"] or impact["chores"] or impact["follow_ups"] or reassign_to is not None:
            _hand_over(conn, person_id, reassign_to)
    _delete_row(conn, t.people, person_id)


def _hand_over(conn: Connection, person_id: int, reassign_to: int | None) -> None:
    if reassign_to is None or reassign_to == person_id:
        raise bad_request("Choose another household member to take over.")
    require_member(conn, reassign_to)
    conn.execute(update(t.projects).where(t.projects.c.owner_id == person_id).values(owner_id=reassign_to))
    conn.execute(update(t.chores).where(t.chores.c.assignee_id == person_id).values(assignee_id=reassign_to))
    follow_ups = update(t.activities).where(_follow_ups_to_hand_over(person_id))
    conn.execute(follow_ups.values(follow_up_for_id=reassign_to))


def delete_record(conn: Connection, table: Table, record_id: int, what: str) -> None:
    """A project, chore or activity. What belongs to it goes too."""
    get(conn, table, record_id, what)
    _delete_row(conn, table, record_id)
