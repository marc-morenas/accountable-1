from fastapi import APIRouter

from accountable.my_day import my_day
from accountable.routes.common import Db, Member, Now

router = APIRouter()


@router.get("/my-day")
def read_my_day(conn: Db, member: Member, now: Now):
    return my_day(conn, member, now.date())
