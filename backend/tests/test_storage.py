from datetime import datetime

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import insert, select
from sqlalchemy.exc import IntegrityError

from accountable import tables as t
from accountable.clock import Clock
from accountable.config import DEFAULT_DB_PATH, Settings
from accountable.main import create_app


def start(path):
    return TestClient(create_app(Settings(db_path=path)))


def test_a_new_database_is_filled_with_sample_data(tmp_path):
    path = tmp_path / "data" / "accountable.db"
    with start(path) as client:
        assert len(client.get("/api/members").json()) == 4
    assert path.exists()


def test_data_survives_a_restart_and_is_not_reseeded(tmp_path):
    path = tmp_path / "accountable.db"
    with start(path) as client:
        members = client.get("/api/members").json()
        client.headers["X-Member-Id"] = str(members[0]["id"])
        for provider in client.get("/api/providers").json():
            assert client.delete(f"/api/providers/{provider['id']}").status_code == 204
        client.post("/api/providers", json={"name": "Only one", "trade": "Shop"})
    with start(path) as client:
        assert [p["name"] for p in client.get("/api/providers").json()] == ["Only one"]


def test_foreign_keys_are_enforced(engine):
    with pytest.raises(IntegrityError), engine.begin() as conn:
        now = datetime(2026, 1, 1)
        conn.execute(
            insert(t.chores).values(
                name="x", assignee_id=99, repeat="daily", start_date=now.date(), schedule_from=now.date(),
                created_at=now, updated_at=now,
            )
        )


def test_a_failed_request_changes_nothing(engine, make, conn):
    make.member()
    conn.rollback()
    with engine.connect() as other:
        assert other.execute(select(t.people)).all() == []


def test_the_clock_reads_a_fixed_time_from_a_file(tmp_path):
    file = tmp_path / "now.txt"
    file.write_text("2026-12-20T14:00:00")
    clock = Clock(file)
    assert clock.now() == datetime(2026, 12, 20, 14, 0)
    file.write_text("2026-12-22T08:00:00\n")
    assert clock.today().isoformat() == "2026-12-22"


def test_a_fixed_time_is_refused_on_the_real_database(monkeypatch, tmp_path):
    monkeypatch.setenv("ACCOUNTABLE_NOW_FILE", str(tmp_path / "now.txt"))
    monkeypatch.delenv("ACCOUNTABLE_DB", raising=False)
    with pytest.raises(RuntimeError):
        Settings.from_env()
    monkeypatch.setenv("ACCOUNTABLE_DB", str(DEFAULT_DB_PATH))
    with pytest.raises(RuntimeError):
        Settings.from_env()
    monkeypatch.setenv("ACCOUNTABLE_DB", str(tmp_path / "e2e.db"))
    assert Settings.from_env().db_path == tmp_path / "e2e.db"
