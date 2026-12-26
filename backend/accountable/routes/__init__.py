"""One file per resource (R13)."""

from fastapi import APIRouter

from accountable.routes import (
    activities,
    chores,
    dashboard,
    members,
    my_day,
    people,
    projects,
    providers,
)

router = APIRouter(prefix="/api")
for module in (members, my_day, dashboard, providers, people, projects, chores, activities):
    router.include_router(module.router)
