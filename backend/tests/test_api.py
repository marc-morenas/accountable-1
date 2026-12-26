"""Every endpoint in R13: that it works, and each error it can return."""

from datetime import timedelta

import pytest
from conftest import NOW, TODAY

from accountable import tables as t

DAY = timedelta(days=1)
iso = str


@pytest.fixture
def home(api):
    """One of everything."""

    class Home:
        me = api.me

    with api.setup() as make:
        Home.laura = make.member("Laura", color="marigold")
        Home.provider = make.provider()
        Home.contact = make.contact("Jordi", provider_id=Home.provider)
        Home.project = make.project(api.me, provider_id=Home.provider, contact_id=Home.contact, budget_cents=1000)
        Home.chore = make.chore(api.me, start_date=TODAY - DAY)
        Home.activity = make.activity(
            api.me, project_id=Home.project, follow_up_date=TODAY, follow_up_for_id=Home.laura
        )
    return Home


# Who you are

CHANGES = [
    ("POST", "/providers", {"name": "Volt", "trade": "Electrical"}),
    ("PATCH", "/providers/{provider}", {"name": "Volt"}),
    ("DELETE", "/providers/{provider}", None),
    ("POST", "/people", {"name": "Pau", "type": "member"}),
    ("PATCH", "/people/{contact}", {"name": "Pau"}),
    ("DELETE", "/people/{contact}", None),
    ("POST", "/projects", {"name": "Shed", "stage": "Idea", "budget_cents": 0}),
    ("PATCH", "/projects/{project}", {"name": "Shed"}),
    ("PATCH", "/projects/{project}/move", {"stage": "Quoted", "position": 1}),
    ("DELETE", "/projects/{project}", None),
    ("POST", "/chores", {"name": "Bins", "assignee_id": 1, "repeat": "daily"}),
    ("PATCH", "/chores/{chore}", {"name": "Bins"}),
    ("POST", "/chores/{chore}/tick", {}),
    ("DELETE", "/chores/{chore}", None),
    ("DELETE", "/chore-completions/1", None),
    ("POST", "/activities", {"kind": "note", "project_id": 1, "description": "Hi"}),
    ("PATCH", "/activities/{activity}", {"description": "Hi"}),
    ("POST", "/activities/{activity}/done", {"done": True}),
    ("DELETE", "/activities/{activity}", None),
]


@pytest.mark.parametrize("header", [None, "", "abc", "999", "-1", "²", "contact"])
@pytest.mark.parametrize(("method", "path", "body"), CHANGES, ids=lambda v: v if isinstance(v, str) else "")
def test_every_change_needs_a_valid_member(api, home, method, path, body, header):
    before = {table.name: api.rows(table) for table in t.metadata.sorted_tables}
    del api.client.headers["X-Member-Id"]
    headers = {}
    if header is not None:
        value = str(home.contact) if header == "contact" else header
        headers = {"X-Member-Id": value.encode()}
    assert "Choose who" in api.fails(400, method, path.format(**vars(home)), body, headers)
    assert {table.name: api.rows(table) for table in t.metadata.sorted_tables} == before


@pytest.mark.parametrize(("method", "path", "body"), CHANGES, ids=lambda v: v if isinstance(v, str) else "")
def test_every_change_works_for_a_valid_member(api, home, method, path, body):
    if "completions" in path:
        api.ok("POST", f"/chores/{home.chore}/tick", {})
    status = {"DELETE": 204, "PATCH": 200}.get(method, 200 if path.endswith(("tick", "done")) else 201)
    api.ok(method, path.format(**vars(home)), body, status)


@pytest.mark.parametrize("resource", ["providers", "people", "projects", "chores", "activities"])
def test_missing_records_are_not_found(api, resource):
    if resource != "activities":
        api.fails(404, "GET", f"/{resource}/99")
    api.fails(404, "GET", f"/{resource}/99/delete-impact")
    api.fails(404, "PATCH", f"/{resource}/99", {"name": "x"})
    api.fails(404, "DELETE", f"/{resource}/99")


def test_missing_targets_of_actions_are_not_found(api):
    api.fails(404, "PATCH", "/projects/99/move", {"stage": "Idea", "position": 1})
    api.fails(404, "POST", "/chores/99/tick", {})
    api.fails(404, "POST", "/activities/99/done", {"done": True})
    api.fails(404, "DELETE", "/chore-completions/99")


def test_unknown_addresses_and_bad_ids_use_the_same_error_shape(api):
    api.fails(404, "GET", "/nothing")
    api.fails(400, "GET", "/projects/abc")
    api.fails(400, "GET", "/projects/99999999999999999999999")


def test_every_response_carries_the_servers_time(api):
    response = api.client.get("/api/members")
    assert response.headers["X-Now"] == "2026-12-20T14:00:00"


def test_changes_are_recorded_under_the_right_member(api, home):
    api.as_member(home.laura)
    api.ok("POST", f"/chores/{home.chore}/tick", {})
    api.ok("PATCH", f"/projects/{home.project}/move", {"stage": "Quoted", "position": 1})
    note = api.ok("POST", "/activities", {"kind": "note", "project_id": home.project, "description": "Hi"}, 201)
    assert {c["done_by_id"] for c in api.rows(t.chore_completions)} == {home.laura}
    stage = next(a for a in api.rows(t.activities) if a["kind"] == "stage")
    assert (stage["logged_by_id"], stage["description"]) == (home.laura, "Moved from Idea to Quoted by Laura")
    assert note["logged_by"]["name"] == "Laura"


# Reading


def test_members_are_listed_in_the_order_they_were_added(api, home):
    assert api.ok("GET", "/members") == [
        {"id": home.me, "name": "Marc", "color": "sea"},
        {"id": home.laura, "name": "Laura", "color": "marigold"},
    ]


def test_new_members_get_the_palette_in_order_then_again(api):
    for name in ["Laura", "Pau", "Nina", "Iris"]:
        api.ok("POST", "/people", {"name": name, "type": "member"}, 201)
    assert [m["color"] for m in api.ok("GET", "/members")] == ["sea", "marigold", "coral", "cerulean", "sea"]


def test_provider_list_and_page_show_linked_records(api, home):
    listed = api.ok("GET", "/providers")[0]
    assert (listed["contact_count"], listed["project_count"]) == (1, 1)
    page = api.ok("GET", f"/providers/{home.provider}")
    assert [c["name"] for c in page["contacts"]] == ["Jordi"]
    assert [p["name"] for p in page["projects"]] == ["Fence repair"]
    assert page["projects"][0]["budget_cents"] == 1000


def test_people_can_be_filtered_by_type(api, home):
    names = lambda query: [p["name"] for p in api.ok("GET", f"/people{query}")]  # noqa: E731
    assert names("") == ["Marc", "Laura", "Jordi"]
    assert names("?type=member") == ["Marc", "Laura"]
    assert names("?type=contact") == ["Jordi"]
    api.fails(400, "GET", "/people?type=robot")


def test_person_pages_show_their_links(api, home):
    contact = api.ok("GET", f"/people/{home.contact}")
    assert contact["provider_name"] == "Aigua Plumbing"
    assert [p["id"] for p in contact["projects"]] == [home.project]
    me = api.ok("GET", f"/people/{home.me}")
    assert [p["id"] for p in me["projects"]] == [home.project]
    assert [c["id"] for c in me["chores"]] == [home.chore]
    assert me["follow_ups"] == []
    laura = api.ok("GET", f"/people/{home.laura}")
    assert [f["activity_id"] for f in laura["follow_ups"]] == [home.activity]


def test_project_views_carry_names_and_flags(api, home):
    project = api.ok("PATCH", f"/projects/{home.project}", {"target_date": iso(TODAY - DAY), "actual_cost_cents": 1001})
    assert (project["late"], project["over_budget"], project["finish_status"]) == (True, True, None)
    assert (project["owner"]["name"], project["provider_name"], project["contact_name"]) == (
        "Marc",
        "Aigua Plumbing",
        "Jordi",
    )
    assert api.ok("GET", "/projects") == [project]
    assert api.ok("GET", f"/projects/{home.project}") == project


def test_chore_page_shows_history_and_next_dates(api, home):
    ticked = api.ok("POST", f"/chores/{home.chore}/tick", {"due_date": iso(TODAY - DAY)})["completions"]
    page = api.ok("GET", f"/chores/{home.chore}")
    assert page["outstanding"] == [iso(TODAY)]
    assert page["next_dates"] == [iso(TODAY + n * DAY) for n in range(5)]
    assert page["history"] == [{**ticked[0], "done_by": {"id": home.me, "name": "Marc", "color": "sea"}}]
    assert page["history"][0]["on_time"] is False
    api.ok("DELETE", f"/chore-completions/{ticked[0]['id']}", status=204)
    assert api.ok("GET", f"/chores/{home.chore}")["history"] == []
    listed = api.ok("GET", "/chores")[0]
    assert (listed["overdue_count"], listed["next_due"], listed["last_done"]) == (1, iso(TODAY), None)


def test_chore_history_is_newest_first(api, home):
    api.ok("POST", f"/chores/{home.chore}/tick", {})
    history = api.ok("GET", f"/chores/{home.chore}")["history"]
    assert [h["due_date"] for h in history] == [iso(TODAY), iso(TODAY - DAY)]


def test_upcoming_chores_are_refused(api, home):
    api.fails(409, "POST", f"/chores/{home.chore}/tick", {"due_date": iso(TODAY + DAY)})


def test_activities_are_listed_newest_first_for_one_record(api, home):
    with api.setup() as make:
        old = make.activity(home.me, person_id=home.contact, occurred_at=NOW - 9 * DAY)
        new = make.activity(home.me, person_id=home.contact, occurred_at=NOW - 2 * DAY)
        make.activity(home.me, project_id=home.project)
    assert [a["id"] for a in api.ok("GET", f"/activities?person_id={home.contact}")] == [new, old]
    assert len(api.ok("GET", f"/activities?project_id={home.project}")) == 2
    assert len(api.ok("GET", "/activities")) == 4


# Field rules


@pytest.mark.parametrize(
    ("path", "body", "message"),
    [
        ("/providers", {"trade": "Shop"}, "Name is required"),
        ("/providers", {"name": "   ", "trade": "Shop"}, "Name is required"),
        ("/providers", {"name": "x" * 121, "trade": "Shop"}, "120"),
        ("/providers", {"name": "x"}, "Trade is required"),
        ("/providers", {"name": "x", "trade": "Magic"}, "Trade"),
        ("/providers", {"name": "x", "trade": "Shop", "website": "javascript:alert(1)"}, "Website"),
        ("/providers", {"name": "x", "trade": "Shop", "website": "not a site"}, "Website"),
        ("/providers", {"name": "x", "trade": "Shop", "colour": "red"}, "Colour"),
        ("/people", {"name": "x"}, "Type is required"),
        ("/people", {"name": "x", "type": "robot"}, "Type"),
        ("/people", {"name": "x", "type": "member", "job_title": "Boss"}, "job title"),
        ("/people", {"name": "x", "type": "contact", "provider_id": 99}, "provider"),
        ("/people", {"name": "x", "type": "contact", "email": "nope"}, "Email"),
        ("/people", {"name": "x", "type": "member", "color": "red"}, "Color"),
        ("/projects", {"stage": "Idea", "budget_cents": 0}, "Name is required"),
        ("/projects", {"name": "x", "budget_cents": 0}, "Stage is required"),
        ("/projects", {"name": "x", "stage": "Later", "budget_cents": 0}, "Stage"),
        ("/projects", {"name": "x", "stage": "Idea"}, "Budget is required"),
        ("/projects", {"name": "x", "stage": "Idea", "budget_cents": -1}, "Budget"),
        ("/projects", {"name": "x", "stage": "Idea", "budget_cents": 10**30}, "Budget"),
        ("/projects", {"name": "x", "stage": "Idea", "budget_cents": 0, "actual_cost_cents": -1}, "Actual cost"),
        ("/projects", {"name": "x", "stage": "Idea", "budget_cents": 0, "owner_id": 99}, "member"),
        ("/projects", {"name": "x", "stage": "Idea", "budget_cents": 0, "provider_id": 99}, "provider"),
        ("/projects", {"name": "x", "stage": "Idea", "budget_cents": 0, "target_date": "soon"}, "Target date"),
        ("/projects", {"name": "x", "stage": "Idea", "budget_cents": 0, "target_date": "9999-12-31"}, "Target date"),
        ("/chores", {"assignee_id": 1, "repeat": "daily"}, "Name is required"),
        ("/chores", {"name": "x", "repeat": "daily"}, "Assignee is required"),
        ("/chores", {"name": "x", "assignee_id": 1}, "Repeat is required"),
        ("/chores", {"name": "x", "assignee_id": 1, "repeat": "yearly"}, "Repeat"),
        ("/chores", {"name": "x", "assignee_id": 1, "repeat": "weekly"}, "weekday"),
        ("/chores", {"name": "x", "assignee_id": 1, "repeat": "weekly", "weekdays": []}, "weekday"),
        ("/chores", {"name": "x", "assignee_id": 1, "repeat": "weekly", "weekdays": [7]}, "Weekdays"),
        ("/chores", {"name": "x", "assignee_id": 1, "repeat": "monthly"}, "day of the month"),
        ("/chores", {"name": "x", "assignee_id": 1, "repeat": "monthly", "month_day": 32}, "Day of the month"),
        ("/chores", {"name": "x", "assignee_id": 99, "repeat": "daily"}, "member"),
        ("/activities", {"kind": "note", "project_id": 1}, "Description is required"),
        ("/activities", {"kind": "stage", "project_id": 1, "description": "x"}, "Kind"),
        ("/activities", {"kind": "note", "description": "x"}, "person or a project"),
        ("/activities", {"kind": "note", "description": "x", "project_id": 1, "person_id": 1}, "person or a project"),
        ("/activities", {"kind": "note", "description": "x", "project_id": 99}, "project"),
        ("/activities", {"kind": "note", "description": "x", "person_id": 99}, "person"),
        ("/activities", {"kind": "note", "description": "x", "project_id": 1, "occurred_at": None}, "When"),
        (
            "/activities",
            {"kind": "note", "description": "x", "project_id": 1, "follow_up_date": "2026-12-24", "follow_up_for_id": 99},
            "member",
        ),
    ],
)
def test_bad_fields_are_refused_with_a_clear_message(api, home, path, body, message):
    table = t.metadata.tables[path.strip("/")]
    before = api.rows(table)
    assert message in api.fails(400, "POST", path, body)
    assert api.rows(table) == before


def test_blank_optional_fields_are_stored_as_empty(api):
    body = {"name": "  Volt  ", "trade": "Electrical", "website": "", "phone": " ", "notes": ""}
    provider = api.ok("POST", "/providers", body, 201)
    assert (provider["name"], provider["website"], provider["phone"], provider["notes"]) == ("Volt", None, None, None)


def test_required_fields_cannot_be_cleared_by_an_edit(api, home):
    assert "Name is required" in api.fails(400, "PATCH", f"/providers/{home.provider}", {"name": None})
    assert "Name is required" in api.fails(400, "PATCH", f"/projects/{home.project}", {"name": " "})


def test_an_edit_changes_only_the_fields_it_sends(api, home):
    before = api.ok("GET", f"/projects/{home.project}")
    after = api.ok("PATCH", f"/projects/{home.project}", {"name": "New fence"})
    ignore = {"name", "updated_at"}
    assert {k: v for k, v in after.items() if k not in ignore} == {k: v for k, v in before.items() if k not in ignore}
    assert after["name"] == "New fence"


def test_a_persons_type_cannot_change(api, home):
    api.fails(400, "PATCH", f"/people/{home.contact}", {"type": "member"})
    api.ok("PATCH", f"/people/{home.contact}", {"type": "contact", "name": "Jordi R"})


def test_a_project_defaults_to_the_current_member_as_owner(api, home):
    api.as_member(home.laura)
    project = api.ok("POST", "/projects", {"name": "x", "stage": "Idea", "budget_cents": 0}, 201)
    assert project["owner"]["name"] == "Laura"


def test_a_move_needs_a_real_stage_and_position(api, home):
    path = f"/projects/{home.project}/move"
    api.fails(400, "PATCH", path, {"stage": "Later", "position": 1})
    api.fails(400, "PATCH", path, {"stage": "Idea"})
    response = api.client.patch(
        "/api" + path, content='{"stage": "Idea", "position": NaN}', headers={"Content-Type": "application/json"}
    )
    assert response.status_code == 400


def test_a_chore_starts_today_and_drops_fields_its_repeat_does_not_use(api, home):
    body = {"name": "Bins", "assignee_id": home.me, "repeat": "weekly", "weekdays": [3, 0, 3], "month_day": 5}
    chore = api.ok("POST", "/chores", body, 201)
    assert (chore["start_date"], chore["weekdays"], chore["month_day"]) == (iso(TODAY), [0, 3], None)
    chore = api.ok("PATCH", f"/chores/{chore['id']}", {"repeat": "monthly", "month_day": 31})
    assert (chore["weekdays"], chore["month_day"]) == (None, 31)


# Activities


def test_a_follow_up_goes_to_the_current_member_by_default(api, home):
    body = {"kind": "call", "project_id": home.project, "description": "Called", "follow_up_date": iso(TODAY)}
    activity = api.ok("POST", "/activities", body, 201)
    assert activity["follow_up_for"]["name"] == "Marc"
    assert (activity["occurred_at"], activity["follow_up_done"]) == (iso(NOW).replace(" ", "T"), False)


def test_an_existing_follow_up_cannot_lose_its_member(api, home):
    api.fails(400, "PATCH", f"/activities/{home.activity}", {"follow_up_for_id": None})


def test_removing_the_follow_up_date_removes_the_follow_up(api, home):
    activity = api.ok("PATCH", f"/activities/{home.activity}", {"follow_up_date": None})
    assert (activity["follow_up_date"], activity["follow_up_for"]) == (None, None)


def test_marking_a_follow_up_done_and_not_done(api, home):
    done = api.ok("POST", f"/activities/{home.activity}/done", {"done": True})
    assert (done["follow_up_done"], done["follow_up_done_at"]) == (True, "2026-12-20T14:00:00")
    api.clock.current = NOW + DAY
    again = api.ok("POST", f"/activities/{home.activity}/done", {"done": True})
    assert again["follow_up_done_at"] == "2026-12-20T14:00:00"
    undone = api.ok("POST", f"/activities/{home.activity}/done", {"done": False})
    assert (undone["follow_up_done"], undone["follow_up_done_at"]) == (False, None)


def test_an_activity_without_a_follow_up_cannot_be_marked_done(api, home):
    with api.setup() as make:
        plain = make.activity(home.me, project_id=home.project)
    api.fails(409, "POST", f"/activities/{plain}/done", {"done": True})


def test_stage_entries_can_be_deleted_but_not_edited(api, home):
    api.ok("PATCH", f"/projects/{home.project}/move", {"stage": "Quoted", "position": 1})
    stage = next(a["id"] for a in api.ok("GET", "/activities") if a["kind"] == "stage")
    api.fails(409, "PATCH", f"/activities/{stage}", {"description": "x"})
    api.ok("DELETE", f"/activities/{stage}", status=204)


def test_an_activity_stays_with_its_record(api, home):
    api.fails(400, "PATCH", f"/activities/{home.activity}", {"project_id": None, "person_id": home.contact})


def test_an_unexpected_error_keeps_the_same_shape(api, monkeypatch):
    from accountable.routes import members

    monkeypatch.setattr(members, "members", lambda _conn: 1 / 0)
    api.client._transport.raise_server_exceptions = False
    assert "went wrong" in api.fails(500, "GET", "/members")
