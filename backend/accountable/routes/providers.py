from fastapi import APIRouter
from sqlalchemy import func, select

from accountable import tables as t
from accountable.db import add, change, get
from accountable.deletion import delete_provider, provider_impact
from accountable.projects import project_views
from accountable.routes.common import Db, Fields, Id, Member, Now
from accountable.schemas import ProviderIn, check, check_edit

router = APIRouter(prefix="/providers")


def _detail(conn, provider_id, today):
    provider = get(conn, t.providers, provider_id, "provider")
    contacts = select(t.people).where(t.people.c.provider_id == provider_id).order_by(t.people.c.name)
    return {
        **provider,
        "contacts": [dict(row) for row in conn.execute(contacts).mappings()],
        "projects": project_views(conn, today, provider_id=provider_id),
    }


@router.get("")
def list_providers(conn: Db):
    def linked(table):
        count = select(func.count()).select_from(table).where(table.c.provider_id == t.providers.c.id)
        return count.scalar_subquery()

    query = select(
        t.providers, linked(t.people).label("contact_count"), linked(t.projects).label("project_count")
    ).order_by(t.providers.c.name)
    return [dict(row) for row in conn.execute(query).mappings()]


@router.post("", status_code=201)
def create(conn: Db, _member: Member, now: Now, fields: Fields):
    return _detail(conn, add(conn, t.providers, check(ProviderIn, fields), now), now.date())


@router.get("/{record_id}")
def read(conn: Db, now: Now, record_id: Id):
    return _detail(conn, record_id, now.date())


@router.patch("/{record_id}")
def edit(conn: Db, _member: Member, now: Now, record_id: Id, fields: Fields):
    provider = get(conn, t.providers, record_id, "provider")
    change(conn, t.providers, record_id, check_edit(ProviderIn, provider, fields), now)
    return _detail(conn, record_id, now.date())


@router.get("/{record_id}/delete-impact")
def delete_impact(conn: Db, record_id: Id):
    return provider_impact(conn, record_id)


@router.delete("/{record_id}", status_code=204)
def remove(conn: Db, _member: Member, record_id: Id):
    delete_provider(conn, record_id)
