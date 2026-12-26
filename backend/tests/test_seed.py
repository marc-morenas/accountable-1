from collections import Counter
from datetime import datetime, timedelta

import pytest
from sqlalchemy import select

from accountable import tables as t
from accountable.chores import chore_states
from accountable.projects import finish_status, is_late, is_over_budget
from accountable.seed import seed

DAYS = [
    datetime(2026, 12, 20, 14, 0),
    *(datetime(2026, 12, 21 + n, 9, 30) for n in range(6)),
    datetime(2026, 2, 28, 23, 59),
    datetime(2028, 2, 29, 0, 1),
    datetime(2027, 1, 1, 0, 0),
    datetime(2026, 10, 31, 12, 0),
]


@pytest.mark.parametrize("now", DAYS, ids=lambda d: d.strftime("%a %Y-%m-%d %H:%M"))
def test_sample_data_meets_every_count(conn, rows, now):
    seed(conn, now)
    today = now.date()
    people, projects = rows(t.people), rows(t.projects)
    members = [p for p in people if p["type"] == "member"]
    member_ids = {m["id"] for m in members}

    assert [m["name"] for m in members] == ["Marc", "Laura", "Pau", "Nina"]
    assert [m["color"] for m in members] == ["sea", "marigold", "coral", "cerulean"]

    providers = rows(t.providers)
    assert len(providers) == 10
    assert len({p["trade"] for p in providers}) >= 8

    contacts = [p for p in people if p["type"] == "contact"]
    assert len(contacts) == 14
    assert sum(c["provider_id"] is not None for c in contacts) > 7

    # Projects
    stages = Counter(p["stage"] for p in projects)
    assert 18 <= len(projects) <= 23
    assert set(stages) == {"Idea", "Quoted", "Planned", "In progress", "Done", "Dropped"}
    assert (stages["Done"], stages["Dropped"]) == (6, 2)
    done = [p for p in projects if p["stage"] == "Done"]
    open_ = [p for p in projects if p["stage"] not in ("Done", "Dropped")]
    assert all(today - timedelta(days=305) <= p["finish_date"] <= today for p in done)
    assert all(p["actual_cost_cents"] > 0 for p in done)
    assert sum(is_over_budget(p) for p in done) == 2
    finished = Counter(finish_status(p) for p in done)
    assert finished["on_time"] >= 1 and finished["late"] >= 2
    late = [p for p in open_ if is_late(p, today)]
    assert len(late) >= 2
    assert sum(is_over_budget(p) for p in open_) >= 3
    ahead = [p["target_date"] for p in open_ if p["target_date"] and p not in late]
    assert all(today <= d <= today + timedelta(days=124) for d in ahead)
    assert max(ahead) > today + timedelta(days=90)
    budgets = [p["budget_cents"] for p in projects]
    assert (min(budgets), max(budgets)) == (8_000, 1_800_000)
    assert {p["owner_id"] for p in projects} == member_ids

    # Chores
    chores = chore_states(conn, today)
    assert len(chores) == 14
    assert {c["assignee"]["id"] for c in chores} == member_ids
    assert {c["repeat"] for c in chores} == {"daily", "weekly", "monthly"}
    assert {c["assignee"]["id"] for c in chores if c["overdue_count"]} == member_ids
    completions = rows(t.chore_completions)
    assert min(c["due_date"] for c in completions) >= today - timedelta(days=28)
    on_time = sum(c["done_at"].date() == c["due_date"] for c in completions)
    assert on_time > 0.8 * len(completions)
    assert on_time < len(completions)
    assert all(c["done_at"].date() >= c["due_date"] for c in completions)
    assert all(c["done_at"] <= now for c in completions)

    # Activities
    activities = rows(t.activities)
    assert 55 <= len(activities) <= 65
    assert {a["logged_by_id"] for a in activities} == member_ids
    assert all(a["occurred_at"] <= now for a in activities)
    follow_ups = [a for a in activities if a["follow_up_date"]]
    open_ups = [a for a in follow_ups if not a["follow_up_done"]]
    assert sum(a["follow_up_date"] < today for a in open_ups) == 5
    assert sum(today <= a["follow_up_date"] <= today + timedelta(days=7) for a in open_ups) == 6
    assert len(open_ups) == 11
    assert sum(a["follow_up_done"] for a in follow_ups) == 8
    assert {a["follow_up_for_id"] for a in follow_ups} == member_ids


def test_stage_entries_match_each_projects_history(conn, rows):
    now = DAYS[0]
    seed(conn, now)
    names = {p["id"]: p["name"] for p in rows(t.people)}
    for project in rows(t.projects):
        entries = conn.execute(
            select(t.activities)
            .where(t.activities.c.project_id == project["id"], t.activities.c.kind == "stage")
            .order_by(t.activities.c.occurred_at)
        ).mappings().all()
        at = None
        for entry in entries:
            text, by = entry["description"].rsplit(" by ", 1)
            old, new = text.removeprefix("Moved from ").split(" to ")
            assert at in (None, old)
            assert by == names[entry["logged_by_id"]]
            at = new
        assert at in (None, project["stage"])
        if project["stage"] == "Done":
            assert entries[-1]["occurred_at"].date() == project["finish_date"]


def test_seeding_twice_gives_one_set(conn, rows):
    seed(conn, DAYS[0])
    first = {table.name: rows(table) for table in t.metadata.sorted_tables}
    seed(conn, DAYS[0])
    assert {table.name: rows(table) for table in t.metadata.sorted_tables} == first
