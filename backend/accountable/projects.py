"""Projects: late, on time, over budget, moves and finish dates (R4, R9)."""

from datetime import date, datetime
from itertools import pairwise

from sqlalchemy import Connection, func, select, update

from accountable import tables as t
from accountable.db import add, change, get, get_linked
from accountable.errors import bad_request
from accountable.people import member_map, require_contact, require_member

STAGES = ("Idea", "Quoted", "Planned", "In progress", "Done", "Dropped")
CLOSED_STAGES = ("Done", "Dropped")

POSITION_STEP = 1000.0
SMALLEST_GAP = 1e-3


def is_open(project: dict) -> bool:
    return project["stage"] not in CLOSED_STAGES


def is_late(project: dict, today: date) -> bool:
    return is_open(project) and project["target_date"] is not None and project["target_date"] < today


def is_on_time(project: dict, today: date) -> bool:
    return is_open(project) and project["target_date"] is not None and project["target_date"] >= today


def finish_status(project: dict) -> str | None:
    """How a Done project compares with its target: on_time, late, or None without a target."""
    if project["stage"] != "Done" or project["target_date"] is None:
        return None
    return "on_time" if project["finish_date"] <= project["target_date"] else "late"


def is_over_budget(project: dict) -> bool:
    return 0 < project["budget_cents"] < project["actual_cost_cents"]


def project_views(conn: Connection, today: date, **filters) -> list[dict]:
    """Projects with their linked names and flags, in pipeline order."""
    contacts = t.people.alias("contacts")
    query = (
        select(t.projects, t.providers.c.name.label("provider_name"), contacts.c.name.label("contact_name"))
        .outerjoin(t.providers, t.projects.c.provider_id == t.providers.c.id)
        .outerjoin(contacts, t.projects.c.contact_id == contacts.c.id)
        .order_by(t.projects.c.position, t.projects.c.id)
    )
    for name, value in filters.items():
        query = query.where(t.projects.c[name] == value)
    members = member_map(conn)
    return [
        {
            **row,
            "owner": members[row["owner_id"]],
            "late": is_late(row, today),
            "over_budget": is_over_budget(row),
            "finish_status": finish_status(row),
        }
        for row in conn.execute(query).mappings()
    ]


def _bottom_of(conn: Connection, stage: str) -> float:
    last = conn.scalar(select(func.max(t.projects.c.position)).where(t.projects.c.stage == stage))
    return POSITION_STEP if last is None else last + POSITION_STEP


def _finish_date(old: dict | None, new: dict, today: date) -> date | None:
    """The finish date after a save. Done projects always have one and no other stage does."""
    given = new["finish_date"]
    was_done = old is not None and old["stage"] == "Done"
    if new["stage"] != "Done":
        if given is not None and not was_done:
            raise bad_request("Only a project that's Done has a finish date.")
        return None
    if given is None:
        if was_done:
            raise bad_request("A project that's Done needs a finish date.")
        return today
    if given > today:
        raise bad_request("The finish date can't be in the future.")
    return given


def _check_links(conn: Connection, old: dict | None, new: dict) -> None:
    require_member(conn, new["owner_id"])
    links = ("provider_id", "contact_id")
    if old and all(old[link] == new[link] for link in links):
        return
    if new["provider_id"] is not None:
        get_linked(conn, t.providers, new["provider_id"], "provider")
    if new["contact_id"] is not None:
        contact = require_contact(conn, new["contact_id"])
        if new["provider_id"] is not None and contact["provider_id"] != new["provider_id"]:
            raise bad_request(f"{contact['name']} doesn't work for that provider.")


def _record_stage_change(
    conn: Connection, project_id: int, old: str, new: str, member_id: int, now: datetime
) -> None:
    member = require_member(conn, member_id)
    entry = {
        "kind": "stage",
        "project_id": project_id,
        "description": f"Moved from {old} to {new} by {member['name']}",
        "occurred_at": now,
        "logged_by_id": member_id,
        "follow_up_done": False,
    }
    add(conn, t.activities, entry, now)


def create_project(conn: Connection, values: dict, member_id: int, now: datetime) -> int:
    defaults = {"provider_id": None, "contact_id": None, "finish_date": None, "budget_cents": 0, "actual_cost_cents": 0}
    project = {**defaults, **values}
    project.setdefault("owner_id", member_id)
    _check_links(conn, None, project)
    project["finish_date"] = _finish_date(None, project, now.date())
    project["position"] = _bottom_of(conn, project["stage"])
    return add(conn, t.projects, project, now)


def update_project(conn: Connection, project_id: int, changes: dict, member_id: int, now: datetime) -> None:
    old = get(conn, t.projects, project_id, "project")
    new = {**old, **changes}
    _check_links(conn, old, new)
    values = {**changes, "finish_date": _finish_date(old, new, now.date())}
    if new["stage"] != old["stage"]:
        # A move says where the card goes. The form doesn't, so it goes to the bottom.
        values.setdefault("position", _bottom_of(conn, new["stage"]))
    change(conn, t.projects, project_id, values, now)
    if new["stage"] != old["stage"]:
        _record_stage_change(conn, project_id, old["stage"], new["stage"], member_id, now)


def move_project(
    conn: Connection, project_id: int, stage: str, position: float, member_id: int, now: datetime
) -> None:
    update_project(conn, project_id, {"stage": stage, "position": position}, member_id, now)
    _spread_out(conn, stage)


def _spread_out(conn: Connection, stage: str) -> None:
    """Renumber a column, keeping its order, once two positions are too close to fit between."""
    table = t.projects
    query = select(table.c.id, table.c.position).where(table.c.stage == stage)
    cards = conn.execute(query.order_by(table.c.position, table.c.id)).all()
    if all(b.position - a.position >= SMALLEST_GAP for a, b in pairwise(cards)):
        return
    for place, card in enumerate(cards, start=1):
        conn.execute(update(table).where(table.c.id == card.id).values(position=place * POSITION_STEP))
