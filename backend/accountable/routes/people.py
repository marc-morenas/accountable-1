from typing import Annotated, Literal

from fastapi import APIRouter, Body
from sqlalchemy import select

from accountable import tables as t
from accountable.activities import open_follow_ups
from accountable.chores import chore_states
from accountable.db import add, change, get, get_linked
from accountable.deletion import delete_person, person_impact
from accountable.errors import bad_request
from accountable.people import next_color
from accountable.projects import project_views
from accountable.routes.common import Db, Fields, Id, Member, Now
from accountable.schemas import DeletePersonIn, PersonIn, check, check_edit

router = APIRouter(prefix="/people")


def _people(conn, *where):
    query = (
        select(t.people, t.providers.c.name.label("provider_name"))
        .outerjoin(t.providers, t.people.c.provider_id == t.providers.c.id)
        .where(*where)
        .order_by(t.people.c.id)
    )
    return [dict(row) for row in conn.execute(query).mappings()]


def _detail(conn, person_id, today):
    get(conn, t.people, person_id, "person")
    person = _people(conn, t.people.c.id == person_id)[0]
    if person["type"] == "contact":
        return {**person, "projects": project_views(conn, today, contact_id=person_id)}
    return {
        **person,
        "projects": project_views(conn, today, owner_id=person_id),
        "chores": [chore for chore in chore_states(conn, today) if chore["assignee_id"] == person_id],
        "follow_ups": open_follow_ups(conn, today, t.activities.c.follow_up_for_id == person_id),
    }


def _check_provider(conn, values):
    if values["provider_id"] is not None:
        get_linked(conn, t.providers, values["provider_id"], "provider")


@router.get("")
def list_people(conn: Db, type: Literal["member", "contact"] | None = None):
    return _people(conn, *([t.people.c.type == type] if type else []))


@router.post("", status_code=201)
def create(conn: Db, _member: Member, now: Now, fields: Fields):
    values = check(PersonIn, fields)
    _check_provider(conn, values)
    values["color"] = next_color(conn) if values["type"] == "member" else None
    return _detail(conn, add(conn, t.people, values, now), now.date())


@router.get("/{record_id}")
def read(conn: Db, now: Now, record_id: Id):
    return _detail(conn, record_id, now.date())


@router.patch("/{record_id}")
def edit(conn: Db, _member: Member, now: Now, record_id: Id, fields: Fields):
    person = get(conn, t.people, record_id, "person")
    if fields.get("type", person["type"]) != person["type"]:
        raise bad_request("A person's type can't be changed.")
    values = check_edit(PersonIn, person, fields)
    _check_provider(conn, values)
    change(conn, t.people, record_id, values, now)
    return _detail(conn, record_id, now.date())


@router.get("/{record_id}/delete-impact")
def delete_impact(conn: Db, record_id: Id):
    return person_impact(conn, record_id)


@router.delete("/{record_id}", status_code=204)
def remove(conn: Db, _member: Member, record_id: Id, body: Annotated[DeletePersonIn | None, Body()] = None):
    delete_person(conn, record_id, body.reassign_to if body else None)
