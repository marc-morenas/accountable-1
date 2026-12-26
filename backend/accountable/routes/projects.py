from fastapi import APIRouter

from accountable import tables as t
from accountable.db import get
from accountable.deletion import delete_record, project_impact
from accountable.projects import create_project, move_project, project_views, update_project
from accountable.routes.common import Db, Fields, Id, Member, Now
from accountable.schemas import MoveIn, ProjectIn, check, check_edit

router = APIRouter(prefix="/projects")


def _detail(conn, project_id, today):
    get(conn, t.projects, project_id, "project")
    return project_views(conn, today, id=project_id)[0]


@router.get("")
def list_projects(conn: Db, now: Now):
    return project_views(conn, now.date())


@router.post("", status_code=201)
def create(conn: Db, member: Member, now: Now, fields: Fields):
    values = check(ProjectIn, {"owner_id": member["id"], **fields})
    return _detail(conn, create_project(conn, values, member["id"], now), now.date())


@router.get("/{record_id}")
def read(conn: Db, now: Now, record_id: Id):
    return _detail(conn, record_id, now.date())


@router.patch("/{record_id}")
def edit(conn: Db, member: Member, now: Now, record_id: Id, fields: Fields):
    project = get(conn, t.projects, record_id, "project")
    update_project(conn, record_id, check_edit(ProjectIn, project, fields), member["id"], now)
    return _detail(conn, record_id, now.date())


@router.patch("/{record_id}/move")
def move(conn: Db, member: Member, now: Now, record_id: Id, body: MoveIn):
    move_project(conn, record_id, body.stage, body.position, member["id"], now)
    return _detail(conn, record_id, now.date())


@router.get("/{record_id}/delete-impact")
def delete_impact(conn: Db, record_id: Id):
    return project_impact(conn, record_id)


@router.delete("/{record_id}", status_code=204)
def remove(conn: Db, _member: Member, record_id: Id):
    delete_record(conn, t.projects, record_id, "project")
