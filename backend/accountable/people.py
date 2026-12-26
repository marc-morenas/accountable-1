"""Household members and provider contacts."""

from sqlalchemy import Connection, func, select

from accountable import tables as t
from accountable.db import get_linked
from accountable.errors import AppError, bad_request

MEMBER_COLORS = ("sea", "marigold", "coral", "cerulean")


def require_member(conn: Connection, person_id: int) -> dict:
    person = get_linked(conn, t.people, person_id, "household member")
    if person["type"] != "member":
        raise bad_request(f"{person['name']} isn't a household member.")
    return person


def require_contact(conn: Connection, person_id: int) -> dict:
    person = get_linked(conn, t.people, person_id, "contact")
    if person["type"] != "contact":
        raise bad_request(f"{person['name']} isn't a provider contact.")
    return person


def current_member(conn: Connection, header: str | None) -> dict:
    """The member named in the X-Member-Id header. Anything else is refused."""
    if header is None or not header.isascii() or not header.isdigit() or len(header) > 15:
        raise AppError(400, "Choose who's using Accountable first.")
    person = conn.execute(
        select(t.people).where(t.people.c.id == int(header), t.people.c.type == "member")
    ).mappings().first()
    if person is None:
        raise AppError(400, "Choose who's using Accountable first.")
    return dict(person)


def members(conn: Connection) -> list[dict]:
    """Every member, in the order they were added."""
    query = select(t.people.c.id, t.people.c.name, t.people.c.color)
    rows = conn.execute(query.where(t.people.c.type == "member").order_by(t.people.c.id)).mappings()
    return [dict(row) for row in rows]


def member_map(conn: Connection) -> dict[int, dict]:
    return {member["id"]: member for member in members(conn)}


def next_color(conn: Connection) -> str:
    """The palette in order, then repeating. A deleted member's color is free again."""
    query = select(t.people.c.color, func.count()).where(t.people.c.type == "member").group_by(t.people.c.color)
    used = {color: count for color, count in conn.execute(query)}
    return min(MEMBER_COLORS, key=lambda color: used.get(color, 0))
