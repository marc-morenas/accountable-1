"""Shared fixtures. Every test gets its own empty database in a temporary folder."""

from datetime import date, datetime

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import insert, select

from accountable import tables as t
from accountable.config import Settings
from accountable.db import create_tables, make_engine
from accountable.main import create_app

# Sunday 20 December 2026, the day used in the mockups.
NOW = datetime(2026, 12, 20, 14, 0)
TODAY = NOW.date()


class FakeClock:
    """A clock that tests can move."""

    def __init__(self, now: datetime = NOW):
        self.current = now

    def now(self) -> datetime:
        return self.current

    def today(self) -> date:
        return self.current.date()


class Make:
    """Inserts records with sensible defaults and returns their ids."""

    def __init__(self, conn):
        self.conn = conn

    def _add(self, table, **values) -> int:
        stamps = {"created_at": NOW, "updated_at": NOW}
        return self.conn.execute(insert(table).values(**(stamps | values))).inserted_primary_key[0]

    def member(self, name="Marc", **values):
        return self._add(t.people, **({"name": name, "type": "member", "color": "sea"} | values))

    def contact(self, name="Joana", **values):
        return self._add(t.people, **({"name": name, "type": "contact"} | values))

    def provider(self, name="Aigua Plumbing", **values):
        return self._add(t.providers, **({"name": name, "trade": "Plumbing"} | values))

    def project(self, owner_id, name="Fence repair", **values):
        defaults = {"stage": "Idea", "position": 1000.0, "budget_cents": 0, "actual_cost_cents": 0}
        return self._add(t.projects, **({"name": name, "owner_id": owner_id} | defaults | values))

    def chore(self, assignee_id, name="Wash the dishes", **values):
        defaults = {"repeat": "daily", "start_date": TODAY}
        merged = defaults | values
        merged.setdefault("schedule_from", merged["start_date"])
        return self._add(t.chores, **({"name": name, "assignee_id": assignee_id} | merged))

    def completion(self, chore_id, due_date, done_by_id, done_at=None):
        done_at = done_at or datetime.combine(due_date, datetime.min.time()).replace(hour=9)
        return self._add(
            t.chore_completions,
            chore_id=chore_id,
            due_date=due_date,
            done_at=done_at,
            done_by_id=done_by_id,
        )

    def activity(self, logged_by_id, **values):
        defaults = {
            "kind": "note",
            "description": "Measured the wall",
            "occurred_at": NOW,
            "follow_up_done": False,
        }
        return self._add(t.activities, **(defaults | {"logged_by_id": logged_by_id} | values))


@pytest.fixture
def clock():
    return FakeClock()


@pytest.fixture
def engine(tmp_path):
    engine = make_engine(tmp_path / "test.db")
    create_tables(engine)
    yield engine
    engine.dispose()


@pytest.fixture
def conn(engine):
    with engine.begin() as conn:
        yield conn


@pytest.fixture
def make(conn):
    return Make(conn)


@pytest.fixture
def rows(conn):
    """Reads every row of a table, in id order."""
    return lambda table: [dict(r) for r in conn.execute(select(table).order_by(table.c.id)).mappings()]


class Api:
    """The app over HTTP, on an empty database, with a member already chosen."""

    def __init__(self, client: TestClient, engine, clock: FakeClock):
        self.client, self.engine, self.clock = client, engine, clock
        with self.setup() as make:
            self.me = make.member("Marc")
        self.as_member(self.me)

    def setup(self):
        """Use as `with api.setup() as make:` to insert records directly."""
        from contextlib import contextmanager

        @contextmanager
        def begin():
            with self.engine.begin() as conn:
                yield Make(conn)

        return begin()

    def as_member(self, member_id):
        self.client.headers["X-Member-Id"] = str(member_id)

    def rows(self, table):
        with self.engine.connect() as conn:
            return [dict(r) for r in conn.execute(select(table).order_by(table.c.id)).mappings()]

    def ok(self, method, path, body=None, status=200):
        response = self.client.request(method, "/api" + path, json=body)
        assert response.status_code == status, response.text
        return response.json() if response.content else None

    def fails(self, status, method, path, body=None, headers=None):
        response = self.client.request(method, "/api" + path, json=body, headers=headers)
        assert response.status_code == status, response.text
        detail = response.json()["detail"]
        assert isinstance(detail, str) and detail
        return detail


@pytest.fixture
def api(tmp_path, clock):
    app = create_app(Settings(db_path=tmp_path / "api.db", seed_when_empty=False), clock=clock)
    with TestClient(app) as client:
        yield Api(client, app.state.engine, clock)
