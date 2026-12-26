"""When chores are due (R5). Plain functions on dates, with no database access."""

from calendar import monthrange
from collections.abc import Collection, Iterator
from dataclasses import dataclass
from datetime import date, timedelta
from itertools import islice

ONE_DAY = timedelta(days=1)


@dataclass(frozen=True)
class Schedule:
    repeat: str  # daily, weekly or monthly
    start: date  # nothing is due before this
    weekdays: tuple[int, ...] = ()  # weekly only, Monday is 0
    month_day: int | None = None  # monthly only, 1 to 31


def schedule_of(chore: dict) -> Schedule:
    return Schedule(
        repeat=chore["repeat"],
        start=chore["schedule_from"],
        weekdays=tuple(chore["weekdays"] or ()),
        month_day=chore["month_day"],
    )


def is_due(schedule: Schedule, day: date) -> bool:
    if day < schedule.start:
        return False
    if schedule.repeat == "daily":
        return True
    if schedule.repeat == "weekly":
        return day.weekday() in schedule.weekdays
    # In a shorter month, the 29th to 31st fall on the last day.
    return day.day == min(schedule.month_day, monthrange(day.year, day.month)[1])


def _due_from(schedule: Schedule, first: date) -> Iterator[date]:
    day = max(first, schedule.start)
    while True:
        if is_due(schedule, day):
            yield day
        day += ONE_DAY


def due_dates(schedule: Schedule, first: date, last: date) -> list[date]:
    """Every due date from first to last, both included."""
    dates = []
    for day in _due_from(schedule, first):
        if day > last:
            return dates
        dates.append(day)


def outstanding(schedule: Schedule, done: Collection[date], today: date) -> list[date]:
    """Due today or earlier, and not done. Oldest first."""
    return [day for day in due_dates(schedule, schedule.start, today) if day not in done]


def overdue(outstanding_dates: list[date], today: date) -> list[date]:
    return [day for day in outstanding_dates if day < today]


def next_due_dates(schedule: Schedule, done: Collection[date], today: date, count: int) -> list[date]:
    """The next due dates from today on, leaving out days already done."""
    return list(islice((day for day in _due_from(schedule, today) if day not in done), count))
