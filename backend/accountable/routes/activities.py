from fastapi import APIRouter

from accountable import tables as t
from accountable.activities import activity_views, create_activity, set_done, update_activity
from accountable.db import get
from accountable.deletion import activity_impact, delete_record
from accountable.errors import not_allowed
from accountable.routes.common import Db, Fields, Id, Member, Now
from accountable.schemas import ActivityIn, DoneIn, check, check_edit

router = APIRouter(prefix="/activities")


def _detail(conn, activity_id):
    return activity_views(conn, t.activities.c.id == activity_id)[0]


@router.get("")
def list_activities(conn: Db, person_id: int | None = None, project_id: int | None = None):
    where = []
    if person_id is not None:
        where.append(t.activities.c.person_id == person_id)
    if project_id is not None:
        where.append(t.activities.c.project_id == project_id)
    return activity_views(conn, *where)


@router.post("", status_code=201)
def create(conn: Db, member: Member, now: Now, fields: Fields):
    values = check(ActivityIn, {"occurred_at": now, **fields})
    return _detail(conn, create_activity(conn, values, member["id"], now))


@router.patch("/{record_id}")
def edit(conn: Db, _member: Member, now: Now, record_id: Id, fields: Fields):
    activity = get(conn, t.activities, record_id, "activity")
    if activity["kind"] == "stage":
        raise not_allowed("Stage changes can't be edited.")
    update_activity(conn, activity, check_edit(ActivityIn, activity, fields), now)
    return _detail(conn, record_id)


@router.post("/{record_id}/done")
def mark_done(conn: Db, _member: Member, now: Now, record_id: Id, body: DoneIn):
    set_done(conn, record_id, body.done, now)
    return _detail(conn, record_id)


@router.get("/{record_id}/delete-impact")
def delete_impact(conn: Db, record_id: Id):
    return activity_impact(conn, record_id)


@router.delete("/{record_id}", status_code=204)
def remove(conn: Db, _member: Member, record_id: Id):
    delete_record(conn, t.activities, record_id, "activity")
