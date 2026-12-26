"""The only source of "today" and "now": the local time of this computer."""

from datetime import date, datetime
from pathlib import Path


class Clock:
    def __init__(self, now_file: Path | None = None):
        self._now_file = now_file

    def now(self) -> datetime:
        if self._now_file:
            return datetime.fromisoformat(self._now_file.read_text().strip())
        return datetime.now().replace(microsecond=0)

    def today(self) -> date:
        return self.now().date()
