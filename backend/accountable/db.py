"""The database engine and small query helpers."""

from collections.abc import Mapping
from datetime import datetime
from pathlib import Path

from sqlalchemy import Connection, Engine, Table, create_engine, event, insert, select, update

from accountable import tables as t
from accountable.errors import AppError, not_found


def make_engine(path: Path) -> Engine:
    path.parent.mkdir(parents=True, exist_ok=True)
    engine = create_engine(
        f"sqlite:///{path}",
        # Take the write lock at the first change, and wait up to 10 seconds for it.
        connect_args={"isolation_level": "IMMEDIATE", "timeout": 10},
    )

    @event.listens_for(engine, "connect")
    def switch_on_foreign_keys(connection, _record):
        # SQLite leaves foreign keys off by default. The only raw SQL in the app.
        connection.execute("PRAGMA foreign_keys = ON")

    return engine


def create_tables(engine: Engine) -> None:
    t.metadata.create_all(engine)


def find(conn: Connection, table: Table, record_id: int) -> dict | None:
    row = conn.execute(select(table).where(table.c.id == record_id)).mappings().first()
    return dict(row) if row else None


def get(conn: Connection, table: Table, record_id: int, what: str) -> dict:
    """The record at this address, or a 404."""
    row = find(conn, table, record_id)
    if row is None:
        raise not_found(what)
    return row


def get_linked(conn: Connection, table: Table, record_id: int, what: str) -> dict:
    """A record that another one refers to, or a 400 if it doesn't exist."""
    row = find(conn, table, record_id)
    if row is None:
        raise AppError(400, f"That {what} no longer exists.")
    return row


def add(conn: Connection, table: Table, values: Mapping, now: datetime) -> int:
    row = {**values, "created_at": now, "updated_at": now}
    return conn.execute(insert(table).values(**row)).inserted_primary_key[0]


def change(conn: Connection, table: Table, record_id: int, values: Mapping, now: datetime) -> None:
    conn.execute(update(table).where(table.c.id == record_id).values(**values, updated_at=now))
