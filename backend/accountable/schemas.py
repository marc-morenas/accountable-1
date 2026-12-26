"""What a record may contain (R4). The same rules check a new record and an edited one."""

from datetime import date, datetime
from typing import Annotated, Any, Literal, TypeVar

from pydantic import (
    AfterValidator,
    BaseModel,
    BeforeValidator,
    ConfigDict,
    Field,
    HttpUrl,
    StringConstraints,
    TypeAdapter,
    ValidationError,
    field_validator,
    model_validator,
)

from accountable.errors import bad_request

Trade = Literal[
    "Plumbing", "Electrical", "Heating", "Building", "Carpentry", "Painting", "Roofing",
    "Gardening", "Cleaning", "Appliances", "Insurance", "Utilities", "Shop", "Other",
]  # fmt: skip
Stage = Literal["Idea", "Quoted", "Planned", "In progress", "Done", "Dropped"]


def _blank_to_none(value: Any) -> Any:
    return None if isinstance(value, str) and not value.strip() else value


def _web_address(value: str) -> str:
    # Only http and https, because the app shows it as a link.
    try:
        url = TypeAdapter(HttpUrl).validate_python(value)
    except ValidationError:
        raise ValueError("needs to be an address such as https://example.com") from None
    if "." not in (url.host or ""):
        raise ValueError("needs to be an address such as https://example.com")
    return value


def _sensible_year(value: date) -> date:
    if not 2000 <= value.year <= 2100:
        raise ValueError("needs a year between 2000 and 2100")
    return value


Text = StringConstraints(strip_whitespace=True, min_length=1, max_length=120)
Name = Annotated[str, Text]
ShortText = Annotated[Annotated[str, Text] | None, BeforeValidator(_blank_to_none)]
LongText = Annotated[
    Annotated[str, StringConstraints(strip_whitespace=True, max_length=10_000)] | None,
    BeforeValidator(_blank_to_none),
]
Day = Annotated[date, AfterValidator(_sensible_year)]
RecordId = Annotated[int, Field(ge=1, le=2**53)]
Cents = Annotated[int, Field(ge=0, le=10**12)]


class Record(BaseModel):
    model_config = ConfigDict(extra="forbid")


class ProviderIn(Record):
    name: Name
    website: Annotated[Annotated[str, Text, AfterValidator(_web_address)] | None, BeforeValidator(_blank_to_none)] = None
    phone: ShortText = None
    trade: Trade
    notes: LongText = None


class PersonIn(Record):
    name: Name
    type: Literal["member", "contact"]
    email: Annotated[
        Annotated[str, Text, StringConstraints(pattern=r"^[^@\s]+@[^@\s]+\.[^@\s]+$")] | None,
        BeforeValidator(_blank_to_none),
    ] = None
    phone: ShortText = None
    job_title: ShortText = None
    provider_id: RecordId | None = None

    @model_validator(mode="after")
    def only_contacts_have_jobs(self):
        if self.type == "member" and (self.job_title or self.provider_id):
            raise ValueError("Only provider contacts have a job title and a provider")
        return self


class ProjectIn(Record):
    name: Name
    owner_id: RecordId
    provider_id: RecordId | None = None
    contact_id: RecordId | None = None
    stage: Stage
    budget_cents: Cents
    actual_cost_cents: Cents = 0
    target_date: Day | None = None
    finish_date: Day | None = None
    notes: LongText = None


class MoveIn(Record):
    stage: Stage
    position: Annotated[float, Field(allow_inf_nan=False, ge=-1e12, le=1e12)]


class ChoreIn(Record):
    name: Name
    assignee_id: RecordId
    repeat: Literal["daily", "weekly", "monthly"]
    weekdays: list[Annotated[int, Field(ge=0, le=6)]] | None = None
    month_day: Annotated[int, Field(ge=1, le=31)] | None = None
    start_date: Day
    notes: LongText = None

    @field_validator("weekdays")
    @classmethod
    def in_order(cls, weekdays):
        return sorted(set(weekdays)) if weekdays else None

    @model_validator(mode="after")
    def keep_what_the_repeat_uses(self):
        if self.repeat == "weekly" and not self.weekdays:
            raise ValueError("Choose at least one weekday")
        if self.repeat == "monthly" and self.month_day is None:
            raise ValueError("Choose a day of the month")
        if self.repeat != "weekly":
            self.weekdays = None
        if self.repeat != "monthly":
            self.month_day = None
        return self


class TickIn(Record):
    due_date: Day | None = None


class ActivityIn(Record):
    kind: Literal["note", "call", "email"]
    person_id: RecordId | None = None
    project_id: RecordId | None = None
    description: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=10_000)]
    occurred_at: datetime
    follow_up_date: Day | None = None
    follow_up_for_id: RecordId | None = None

    @field_validator("occurred_at")
    @classmethod
    def local_time(cls, value: datetime):
        if value.tzinfo is not None:
            raise ValueError("needs to be a local time")
        _sensible_year(value.date())
        return value

    @model_validator(mode="after")
    def about_one_thing(self):
        if (self.person_id is None) == (self.project_id is None):
            raise ValueError("Choose either a person or a project")
        if self.follow_up_date is None:
            self.follow_up_for_id = None
        return self


class DoneIn(Record):
    done: bool


class DeletePersonIn(Record):
    reassign_to: RecordId | None = None


LABELS = {
    "budget_cents": "Budget",
    "actual_cost_cents": "Actual cost",
    "month_day": "Day of the month",
    "owner_id": "Owner",
    "assignee_id": "Assignee",
    "provider_id": "Provider",
    "contact_id": "Contact",
    "occurred_at": "When",
    "follow_up_for_id": "Follow-up member",
}

Model = TypeVar("Model", bound=Record)


def explain(errors: list[dict]) -> str:
    """The first problem, as a sentence for the person using the app."""
    error = errors[0]
    message = error["msg"].removeprefix("Value error, ")
    names = [part for part in error["loc"] if isinstance(part, str) and part not in ("body", "path", "query")]
    if not names:
        return f"{message}."
    label = LABELS.get(names[0]) or names[0].replace("_", " ").capitalize()
    empty = error["type"] in ("missing", "string_too_short") or (
        error["input"] is None and error["type"].endswith("_type")
    )
    if empty or (error["type"] == "literal_error" and error["input"] is None):
        return f"{label} is required."
    if error["type"] == "extra_forbidden":
        return f"{label} can't be set."
    if error["type"] == "string_pattern_mismatch":
        return f"{label} isn't in the right format."
    return f"{label}: {message[0].lower()}{message[1:]}."


def check(model: type[Model], values: dict) -> dict:
    """The cleaned-up values of a whole record, or a 400 that says what's wrong."""
    try:
        return model.model_validate(values).model_dump()
    except ValidationError as error:
        raise bad_request(explain(error.errors())) from None


def check_edit(model: type[Model], existing: dict, changes: dict) -> dict:
    """The record as it would be after an edit, checked as a whole."""
    current = {field: existing[field] for field in model.model_fields}
    return check(model, {**current, **changes})
