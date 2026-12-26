"""Settings, read from the environment."""

import os
from dataclasses import dataclass
from pathlib import Path

DEFAULT_DB_PATH = Path(__file__).resolve().parents[1] / "data" / "accountable.db"


@dataclass(frozen=True)
class Settings:
    db_path: Path = DEFAULT_DB_PATH
    # For tests only: a file holding the date and time to use as "now".
    now_file: Path | None = None
    seed_when_empty: bool = True

    @classmethod
    def from_env(cls) -> "Settings":
        db_path = Path(os.environ.get("ACCOUNTABLE_DB") or DEFAULT_DB_PATH)
        now_file = os.environ.get("ACCOUNTABLE_NOW_FILE")
        if now_file and db_path.resolve() == DEFAULT_DB_PATH:
            raise RuntimeError("ACCOUNTABLE_NOW_FILE is for tests, which must not open the real database.")
        return cls(db_path=db_path, now_file=Path(now_file) if now_file else None)
