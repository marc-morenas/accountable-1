from datetime import date

import pytest

from accountable.schedule import Schedule, due_dates, is_due, next_due_dates, outstanding, overdue

D = date


def daily(start):
    return Schedule("daily", start)


def weekly(start, *weekdays):
    return Schedule("weekly", start, weekdays=weekdays)


def monthly(start, day):
    return Schedule("monthly", start, month_day=day)


def test_daily_is_due_every_day():
    assert due_dates(daily(D(2026, 12, 1)), D(2026, 12, 3), D(2026, 12, 5)) == [
        D(2026, 12, 3),
        D(2026, 12, 4),
        D(2026, 12, 5),
    ]


def test_weekly_is_due_on_each_chosen_weekday():
    mon_and_thu = weekly(D(2026, 12, 1), 0, 3)
    assert due_dates(mon_and_thu, D(2026, 12, 7), D(2026, 12, 20)) == [
        D(2026, 12, 7),
        D(2026, 12, 10),
        D(2026, 12, 14),
        D(2026, 12, 17),
    ]


def test_monthly_is_due_on_its_day():
    assert due_dates(monthly(D(2026, 1, 1), 5), D(2026, 1, 1), D(2026, 3, 31)) == [
        D(2026, 1, 5),
        D(2026, 2, 5),
        D(2026, 3, 5),
    ]


@pytest.mark.parametrize(
    ("month_day", "due", "not_due"),
    [
        (31, D(2026, 4, 30), D(2026, 4, 29)),
        (31, D(2026, 2, 28), D(2026, 2, 27)),
        (31, D(2028, 2, 29), D(2028, 2, 28)),
        (30, D(2027, 2, 28), D(2027, 2, 27)),
        (29, D(2028, 2, 29), D(2028, 2, 28)),
        (29, D(2027, 2, 28), D(2027, 2, 27)),
        (31, D(2026, 1, 31), D(2026, 1, 30)),
    ],
)
def test_monthly_falls_on_the_last_day_of_a_shorter_month(month_day, due, not_due):
    schedule = monthly(D(2026, 1, 1), month_day)
    assert is_due(schedule, due)
    assert not is_due(schedule, not_due)


def test_nothing_is_due_before_the_start_date():
    schedule = daily(D(2026, 12, 10))
    assert not is_due(schedule, D(2026, 12, 9))
    assert due_dates(schedule, D(2026, 12, 1), D(2026, 12, 11)) == [D(2026, 12, 10), D(2026, 12, 11)]


def test_next_five_due_dates_start_today():
    assert next_due_dates(weekly(D(2026, 1, 1), 6), set(), D(2026, 12, 20), 5) == [
        D(2026, 12, 20),
        D(2026, 12, 27),
        D(2027, 1, 3),
        D(2027, 1, 10),
        D(2027, 1, 17),
    ]


def test_next_due_dates_skip_today_once_it_is_done():
    today = D(2026, 12, 20)
    assert next_due_dates(daily(D(2026, 12, 1)), {today}, today, 2) == [D(2026, 12, 21), D(2026, 12, 22)]


def test_next_due_dates_wait_for_a_start_date_next_year():
    assert next_due_dates(monthly(D(2027, 6, 1), 31), set(), D(2026, 12, 20), 2) == [
        D(2027, 6, 30),
        D(2027, 7, 31),
    ]


def test_due_today_is_outstanding_but_not_overdue():
    today = D(2026, 12, 20)
    dates = outstanding(daily(today), set(), today)
    assert dates == [today]
    assert overdue(dates, today) == []


def test_due_yesterday_is_overdue():
    today = D(2026, 12, 20)
    dates = outstanding(daily(D(2026, 12, 19)), set(), today)
    assert overdue(dates, today) == [D(2026, 12, 19)]


def test_a_missed_day_stays_while_the_next_one_still_appears():
    today = D(2026, 12, 20)
    schedule = daily(D(2026, 12, 17))
    done = {D(2026, 12, 17), D(2026, 12, 19)}
    assert outstanding(schedule, done, today) == [D(2026, 12, 18), today]
    assert next_due_dates(schedule, done, today, 1) == [today]
