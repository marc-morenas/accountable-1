from datetime import date, datetime, timedelta

import pytest
from conftest import NOW, TODAY

from accountable import tables as t
from accountable.chores import chore_states, tick, undo, update_chore
from accountable.errors import AppError

DAY = timedelta(days=1)


def state(conn, chore_id, today=TODAY):
    return next(s for s in chore_states(conn, today) if s["id"] == chore_id)


def test_tick_without_a_date_completes_every_outstanding_day(conn, make, rows):
    marc = make.member()
    chore = make.chore(marc, start_date=TODAY - 3 * DAY)
    done = tick(conn, chore, marc, NOW)
    assert [c["due_date"] for c in done] == [TODAY - 3 * DAY, TODAY - 2 * DAY, TODAY - DAY, TODAY]
    assert [c["id"] for c in done] == [r["id"] for r in rows(t.chore_completions)]
    assert all(r["done_at"] == NOW and r["done_by_id"] == marc for r in rows(t.chore_completions))
    assert state(conn, chore)["outstanding"] == []


def test_tick_with_a_date_completes_only_that_day(conn, make):
    marc = make.member()
    chore = make.chore(marc, start_date=TODAY - 2 * DAY)
    tick(conn, chore, marc, NOW, TODAY - DAY)
    assert state(conn, chore)["outstanding"] == [TODAY - 2 * DAY, TODAY]


def test_an_upcoming_day_cannot_be_ticked(conn, make, rows):
    marc = make.member()
    chore = make.chore(marc)
    with pytest.raises(AppError) as error:
        tick(conn, chore, marc, NOW, TODAY + DAY)
    assert error.value.status == 409
    assert rows(t.chore_completions) == []


def test_a_day_the_chore_is_not_due_cannot_be_ticked(conn, make):
    marc = make.member()
    chore = make.chore(marc, repeat="weekly", weekdays=[0], start_date=TODAY - 14 * DAY)
    with pytest.raises(AppError) as error:
        tick(conn, chore, marc, NOW, TODAY)
    assert error.value.status == 400


def test_ticking_twice_keeps_one_completion(conn, make, rows):
    marc, laura = make.member(), make.member("Laura")
    chore = make.chore(marc)
    tick(conn, chore, marc, NOW, TODAY)
    assert tick(conn, chore, laura, NOW, TODAY) == []
    assert tick(conn, chore, laura, NOW) == []
    assert [r["done_by_id"] for r in rows(t.chore_completions)] == [marc]


def test_on_time_is_the_due_day_and_late_is_after(conn, make):
    marc = make.member()
    chore = make.chore(marc, start_date=TODAY - DAY)
    late, on_time = tick(conn, chore, marc, NOW)
    assert (late["on_time"], on_time["on_time"]) == (False, True)


def test_undo_restores_each_day(conn, make):
    marc = make.member()
    chore = make.chore(marc, start_date=TODAY - DAY)
    first, second = tick(conn, chore, marc, NOW)
    undo(conn, first["id"])
    assert state(conn, chore)["outstanding"] == [TODAY - DAY]
    undo(conn, second["id"])
    assert state(conn, chore)["outstanding"] == [TODAY - DAY, TODAY]


def test_undoing_a_missing_completion_is_not_found(conn):
    with pytest.raises(AppError) as error:
        undo(conn, 99)
    assert error.value.status == 404


def test_a_new_repeat_clears_old_overdue_days_and_keeps_history(conn, make, rows):
    marc = make.member()
    chore = make.chore(marc, start_date=TODAY - 5 * DAY)
    make.completion(chore, TODAY - 5 * DAY, marc)
    update_chore(conn, chore, {"repeat": "weekly", "weekdays": [6]}, NOW)
    row = rows(t.chores)[0]
    assert row["schedule_from"] == TODAY
    assert row["start_date"] == TODAY - 5 * DAY
    assert state(conn, chore)["outstanding"] == [TODAY]
    assert len(rows(t.chore_completions)) == 1


@pytest.mark.parametrize(
    "changes",
    [{"weekdays": [0, 2]}, {"start_date": TODAY - 2 * DAY}],
    ids=["weekdays", "start date"],
)
def test_editing_the_weekdays_or_start_date_also_restarts_the_schedule(conn, make, rows, changes):
    marc = make.member()
    chore = make.chore(marc, repeat="weekly", weekdays=[0], start_date=TODAY - 20 * DAY)
    update_chore(conn, chore, changes, NOW)
    assert rows(t.chores)[0]["schedule_from"] == TODAY


def test_a_start_date_in_the_future_is_respected(conn, make, rows):
    marc = make.member()
    chore = make.chore(marc)
    start = date(2027, 1, 10)
    update_chore(conn, chore, {"start_date": start}, NOW)
    assert rows(t.chores)[0]["schedule_from"] == start
    # A later change to the repeat still waits for that start date.
    update_chore(conn, chore, {"repeat": "monthly", "month_day": 31}, NOW)
    assert rows(t.chores)[0]["schedule_from"] == start
    assert state(conn, chore)["next_due"] == date(2027, 1, 31)


def test_saving_the_same_schedule_or_a_new_name_keeps_overdue_days(conn, make, rows):
    marc = make.member()
    start = TODAY - 2 * DAY
    chore = make.chore(marc, start_date=start)
    update_chore(conn, chore, {"name": "Dishes", "repeat": "daily", "start_date": start}, NOW)
    assert rows(t.chores)[0]["schedule_from"] == start
    assert len(state(conn, chore)["outstanding"]) == 3


def test_reassigning_moves_overdue_days(conn, make):
    marc, laura = make.member(), make.member("Laura")
    chore = make.chore(marc, start_date=TODAY - 2 * DAY)
    update_chore(conn, chore, {"assignee_id": laura}, NOW)
    assert state(conn, chore)["assignee"]["name"] == "Laura"
    assert state(conn, chore)["overdue_count"] == 2


def test_state_gives_what_the_table_needs(conn, make):
    marc = make.member()
    chore = make.chore(marc, repeat="weekly", weekdays=[5], start_date=TODAY - 15 * DAY)
    done_at = datetime(2026, 12, 12, 18, 0)
    make.completion(chore, date(2026, 12, 12), marc, done_at)
    found = state(conn, chore)
    assert found["last_done"] == done_at
    assert found["overdue_count"] == 2
    assert found["next_due"] == date(2026, 12, 26)
