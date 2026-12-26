from fastapi import APIRouter

from accountable.people import members
from accountable.routes.common import Db

router = APIRouter()


@router.get("/members")
def list_members(conn: Db):
    return members(conn)
