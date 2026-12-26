"""The six tables. Money is whole cents, dates are calendar dates, timestamps are local."""

from sqlalchemy import (
    JSON,
    Boolean,
    CheckConstraint,
    Column,
    Date,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    MetaData,
    String,
    Table,
    Text,
    UniqueConstraint,
)

metadata = MetaData()


def _table(name: str, *columns) -> Table:
    return Table(
        name,
        metadata,
        Column("id", Integer, primary_key=True),
        *columns,
        Column("created_at", DateTime, nullable=False),
        Column("updated_at", DateTime, nullable=False),
        # Ids are never reused, so an old link can't open a different record.
        sqlite_autoincrement=True,
    )


def _ref(name: str, target: str, ondelete: str, nullable: bool = True) -> Column:
    return Column(name, Integer, ForeignKey(f"{target}.id", ondelete=ondelete), nullable=nullable, index=True)


providers = _table(
    "providers",
    Column("name", String, nullable=False),
    Column("website", String),
    Column("phone", String),
    Column("trade", String, nullable=False),
    Column("notes", Text),
)

people = _table(
    "people",
    Column("name", String, nullable=False),
    Column("type", String, nullable=False),
    Column("email", String),
    Column("phone", String),
    Column("job_title", String),
    _ref("provider_id", "providers", "SET NULL"),
    Column("color", String),
)

projects = _table(
    "projects",
    Column("name", String, nullable=False),
    _ref("owner_id", "people", "RESTRICT", nullable=False),
    _ref("provider_id", "providers", "SET NULL"),
    _ref("contact_id", "people", "SET NULL"),
    Column("stage", String, nullable=False),
    Column("position", Float, nullable=False),
    Column("budget_cents", Integer, nullable=False),
    Column("actual_cost_cents", Integer, nullable=False),
    Column("target_date", Date),
    Column("finish_date", Date),
    Column("notes", Text),
)

chores = _table(
    "chores",
    Column("name", String, nullable=False),
    _ref("assignee_id", "people", "RESTRICT", nullable=False),
    Column("repeat", String, nullable=False),
    Column("weekdays", JSON(none_as_null=True)),  # Monday is 0
    Column("month_day", Integer),
    Column("start_date", Date, nullable=False),
    Column("schedule_from", Date, nullable=False),
    Column("notes", Text),
)

chore_completions = _table(
    "chore_completions",
    _ref("chore_id", "chores", "CASCADE", nullable=False),
    Column("due_date", Date, nullable=False),
    Column("done_at", DateTime, nullable=False),
    _ref("done_by_id", "people", "SET NULL"),
    UniqueConstraint("chore_id", "due_date"),
)

activities = _table(
    "activities",
    Column("kind", String, nullable=False),
    _ref("person_id", "people", "CASCADE"),
    _ref("project_id", "projects", "CASCADE"),
    Column("description", Text, nullable=False),
    Column("occurred_at", DateTime, nullable=False),
    _ref("logged_by_id", "people", "SET NULL"),
    Column("follow_up_date", Date),
    _ref("follow_up_for_id", "people", "SET NULL"),
    Column("follow_up_done", Boolean, nullable=False, default=False),
    Column("follow_up_done_at", DateTime),
    CheckConstraint("(person_id IS NULL) <> (project_id IS NULL)", name="about_one_thing"),
)
