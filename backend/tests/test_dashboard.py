"""Each figure against a small, hand-counted data set."""

from datetime import date, datetime, timedelta

import pytest
from conftest import NOW, TODAY

DAY = timedelta(days=1)


def names(rows):
    return [r["name"] for r in rows]


def test_chore_figures(api):
    with api.setup() as make:
        laura = make.member("Laura")
        make.chore(api.me, "Dishes", start_date=TODAY - 3 * DAY)  # 3 overdue, and due today
        make.chore(laura, "Bins", repeat="weekly", weekdays=[5], start_date=TODAY - DAY)  # 1 overdue
        make.chore(laura, "Sheets", repeat="weekly", weekdays=[6], start_date=TODAY)  # due today
        done = make.chore(api.me, "Cat")
        make.completion(done, TODAY, api.me)
        make.chore(api.me, "Later", start_date=TODAY + DAY)
    data = api.ok("GET", "/dashboard")
    tiles = data["tiles"]
    assert (tiles["chores_due_today"], tiles["overdue_chores"], tiles["oldest_overdue_days"]) == (2, 2, 3)
    assert names(data["chores_due"]) == ["Dishes", "Bins", "Sheets"]
    assert data["chores_due"][1]["assignee"]["name"] == "Laura"


def test_project_figures(api):
    with api.setup() as make:
        make.project(api.me, "late by 1", target_date=TODAY - DAY)
        make.project(api.me, "late by 9", target_date=TODAY - 9 * DAY, stage="Planned")
        make.project(api.me, "today", target_date=TODAY)
        make.project(api.me, "in 30", target_date=TODAY + 30 * DAY)
        make.project(api.me, "in 31", target_date=TODAY + 31 * DAY)
        make.project(api.me, "no date")
        make.project(api.me, "dropped", stage="Dropped", target_date=TODAY - DAY)
        make.project(api.me, "done", stage="Done", target_date=TODAY - DAY, finish_date=TODAY)
    data = api.ok("GET", "/dashboard")
    tiles = data["tiles"]
    assert (tiles["projects_on_time"], tiles["open_projects"], tiles["projects_without_date"]) == (3, 6, 1)
    assert tiles["late_projects"] == 2
    assert names(data["late_projects"]) == ["late by 9", "late by 1"]
    assert [p["days_left"] for p in data["late_projects"]] == [-9, -1]
    assert names(data["upcoming_projects"]) == ["today", "in 30"]
    assert data["projects_by_stage"] == [
        {"stage": "Idea", "count": 5},
        {"stage": "Quoted", "count": 0},
        {"stage": "Planned", "count": 1},
        {"stage": "In progress", "count": 0},
        {"stage": "Done", "count": 1},
    ]


def test_projects_finished_by_month(api):
    with api.setup() as make:
        done = lambda finish, target=None: make.project(  # noqa: E731
            api.me, stage="Done", finish_date=finish, target_date=target
        )
        done(date(2026, 12, 1), date(2026, 12, 1))
        # Finished late: counted in the month it was finished, not the month it was due
        done(date(2026, 12, 2), date(2026, 11, 30))
        done(date(2026, 1, 31))
        done(date(2025, 12, 31))  # more than 12 months ago
    months = api.ok("GET", "/dashboard")["projects_finished"]
    assert [m["month"] for m in months] == [f"2026-{n:02}" for n in range(1, 13)]
    counts = {m["month"]: (m["on_time"], m["late"], m["no_target"]) for m in months}
    assert counts["2026-12"] == (1, 1, 0)
    assert counts["2026-01"] == (0, 0, 1)
    assert counts["2026-06"] == (0, 0, 0)
    assert sum(map(sum, counts.values())) == 3


@pytest.mark.parametrize(
    ("today", "expected"),
    [
        # Monday: nothing from last week counts, and today's undone chore isn't overdue
        (date(2026, 12, 14), {"Marc": (0, 0, 0), "Laura": (0, 0, 0)}),
        (date(2026, 12, 20), {"Marc": (1, 1, 4), "Laura": (0, 0, 0)}),
    ],
    ids=["Monday", "Sunday"],
)
def test_chores_this_week(api, today, expected):
    api.clock.current = datetime.combine(today, NOW.time())
    with api.setup() as make:
        laura = make.member("Laura")
        chore = make.chore(api.me, start_date=date(2026, 12, 7))
        # Ticked by Laura, but it's Marc's chore
        make.completion(chore, date(2026, 12, 13), laura)
        if today > date(2026, 12, 14):
            make.completion(chore, date(2026, 12, 14), laura)
            make.completion(chore, date(2026, 12, 15), laura, datetime(2026, 12, 16, 9))
    week = api.ok("GET", "/dashboard")["chores_this_week"]
    assert {w["member"]["name"]: (w["on_time"], w["late"], w["overdue"]) for w in week} == expected


def test_follow_ups_for_everyone(api):
    with api.setup() as make:
        laura = make.member("Laura")
        for days, who, text in [(7, laura, "d"), (0, laura, "c"), (-2, api.me, "a"), (-1, laura, "b"), (8, laura, "x")]:
            make.activity(
                api.me, person_id=laura, description=text, follow_up_date=TODAY + days * DAY, follow_up_for_id=who
            )
        make.activity(
            api.me, person_id=laura, follow_up_date=TODAY, follow_up_for_id=laura, follow_up_done=True, follow_up_done_at=NOW
        )
    found = api.ok("GET", "/dashboard")["follow_ups"]
    assert [f["description"] for f in found] == ["a", "b", "c", "d"]
    assert [f["for"]["name"] for f in found] == ["Marc", "Laura", "Laura", "Laura"]


def test_recent_activity_mixes_activities_and_ticks(api):
    with api.setup() as make:
        project = make.project(api.me, "Boiler")
        chore = make.chore(api.me, "Bins", start_date=TODAY - 9 * DAY)
        for n in range(12):
            make.activity(api.me, project_id=project, description=f"n{n}", occurred_at=NOW - n * DAY - timedelta(hours=1))
        # One tick that completed three days is one line
        for n in range(3):
            make.completion(chore, TODAY - n * DAY, api.me, NOW)
    recent = api.ok("GET", "/dashboard")["recent"]
    assert len(recent) == 10
    assert recent[0] == {
        "kind": "chore",
        "text": "Ticked Bins",
        "about": {"type": "chore", "id": chore, "name": "Bins"},
        "by": {"id": api.me, "name": "Marc", "color": "sea"},
        "at": "2026-12-20T14:00:00",
    }
    assert [r["text"] for r in recent[1:]] == [f"n{n}" for n in range(9)]
    assert recent[1]["about"] == {"type": "project", "id": project, "name": "Boiler"}


def test_no_money_field_is_returned(api):
    from accountable.seed import seed

    with api.engine.begin() as conn:
        seed(conn, NOW)

    def keys(value):
        if isinstance(value, dict):
            return set(value) | set().union(*map(keys, value.values()))
        if isinstance(value, list):
            return set().union(*map(keys, value))
        return set()

    found = keys(api.ok("GET", "/dashboard"))
    assert "target_date" in found
    assert not [key for key in found if any(word in key for word in ("cents", "budget", "cost", "money", "spen"))]
