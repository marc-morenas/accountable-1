from fastapi import APIRouter
from sqlalchemy import select

from accountable import tables as t
from accountable.chores import chore_states, completion_view, create_chore, tick, undo, update_chore
from accountable.db import get
from accountable.deletion import chore_impact, delete_record
from accountable.people import member_map
from accountable.routes.common import Db, Fields, Id, Member, Now
from accountable.schedule import next_due_dates, schedule_of
from accountable.schemas import ChoreIn, TickIn, check, check_edit

router = APIRouter()


def _detail(conn, chore_id, today):
    get(conn, t.chores, chore_id, "chore")
    chore = chore_states(conn, today, chore_id)[0]
    table = t.chore_completions
    query = select(table).where(table.c.chore_id == chore_id).order_by(table.c.due_date.desc())
    completions = conn.execute(query).mappings().all()
    members = member_map(conn)
    done = {row["due_date"] for row in completions}
    return {
        **chore,
        "next_dates": next_due_dates(schedule_of(chore), done, today, 5),
        "history": [{**completion_view(row), "done_by": members.get(row["done_by_id"])} for row in completions],
    }


@router.get("/chores")
def list_chores(conn: Db, now: Now):
    return chore_states(conn, now.date())


@router.post("/chores", status_code=201)
def create(conn: Db, _member: Member, now: Now, fields: Fields):
    values = check(ChoreIn, {"start_date": now.date(), **fields})
    return _detail(conn, create_chore(conn, values, now), now.date())


@router.get("/chores/{record_id}")
def read(conn: Db, now: Now, record_id: Id):
    return _detail(conn, record_id, now.date())


@router.patch("/chores/{record_id}")
def edit(conn: Db, _member: Member, now: Now, record_id: Id, fields: Fields):
    chore = get(conn, t.chores, record_id, "chore")
    update_chore(conn, record_id, check_edit(ChoreIn, chore, fields), now)
    return _detail(conn, record_id, now.date())


@router.post("/chores/{record_id}/tick")
def tick_chore(conn: Db, member: Member, now: Now, record_id: Id, body: TickIn):
    return {"completions": tick(conn, record_id, member["id"], now, body.due_date)}


@router.delete("/chore-completions/{record_id}", status_code=204)
def undo_tick(conn: Db, _member: Member, record_id: Id):
    undo(conn, record_id)


@router.get("/chores/{record_id}/delete-impact")
def delete_impact(conn: Db, record_id: Id):
    return chore_impact(conn, record_id)


@router.delete("/chores/{record_id}", status_code=204)
def remove(conn: Db, _member: Member, record_id: Id):
    delete_record(conn, t.chores, record_id, "chore")
