from fastapi import APIRouter

from accountable.dashboard import dashboard
from accountable.routes.common import Db, Now

router = APIRouter()


@router.get("/dashboard")
def read_dashboard(conn: Db, now: Now):
    return dashboard(conn, now.date())
