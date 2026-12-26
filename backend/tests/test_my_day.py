from datetime import timedelta

from conftest import NOW, TODAY

DAY = timedelta(days=1)


def follow_up(make, me, days, text="Chase", **values):
    subject = values.pop("about", None) or {"person_id": me}
    return make.activity(
        me, description=text, follow_up_date=TODAY + days * DAY, follow_up_for_id=me, **subject, **values
    )


def test_a_member_is_needed(api):
    del api.client.headers["X-Member-Id"]
    api.fails(400, "GET", "/my-day")


def test_an_empty_day(api):
    day = api.ok("GET", "/my-day")
    assert (day["overdue"], day["today_items"], day["coming_up"], day["done_today"]) == ([], [], [], [])
    assert day["counts"] == {"overdue": 0, "due_today": 0, "done_today": 0, "to_do": 0, "coming_up": 0}


def test_overdue_and_today_oldest_first(api):
    with api.setup() as make:
        make.chore(api.me, "Bins", start_date=TODAY - 2 * DAY)
        make.chore(api.me, "Sheets", repeat="weekly", weekdays=[6], start_date=TODAY)
        project = make.project(api.me, "New boiler")
        follow_up(make, api.me, -3, "Chase the quote", about={"project_id": project})
        follow_up(make, api.me, -1, "Buy tape")
        follow_up(make, api.me, 0, "Call Jordi")
    day = api.ok("GET", "/my-day")
    assert [i.get("name") or i["description"] for i in day["overdue"]] == ["Chase the quote", "Bins", "Buy tape"]
    assert [i.get("name") or i["description"] for i in day["today_items"]] == ["Sheets", "Call Jordi"]
    quote, bins, _ = day["overdue"]
    assert quote["about"] == {"type": "project", "id": project, "name": "New boiler"}
    assert quote["days_overdue"] == 3
    # One row for a chore, however many days are missed, even when it's also due today
    assert (bins["overdue_count"], bins["days_overdue"], bins["due_today"]) == (2, 2, True)
    counts = day["counts"]
    assert (counts["overdue"], counts["due_today"], counts["to_do"]) == (3, 3, 5)


def test_only_this_members_items(api):
    with api.setup() as make:
        laura = make.member("Laura")
        make.chore(laura, start_date=TODAY - DAY)
        make.activity(api.me, person_id=laura, follow_up_date=TODAY, follow_up_for_id=laura)
    day = api.ok("GET", "/my-day")
    assert day["counts"]["to_do"] == day["counts"]["coming_up"] == 0
    api.as_member(laura)
    assert api.ok("GET", "/my-day")["counts"]["to_do"] == 2


def test_coming_up_covers_the_next_seven_days(api):
    with api.setup() as make:
        make.chore(api.me, "Bins", repeat="weekly", weekdays=[0, 6], start_date=TODAY)
        follow_up(make, api.me, 1, "Tomorrow")
        follow_up(make, api.me, 7, "In a week")
        follow_up(make, api.me, 8, "Too far")
        follow_up(make, api.me, 2, "Done early", follow_up_done=True, follow_up_done_at=NOW - DAY)
    day = api.ok("GET", "/my-day")
    found = [(d["date"], [i.get("name") or i["description"] for i in d["items"]]) for d in day["coming_up"]]
    assert found == [
        (str(TODAY + DAY), ["Bins", "Tomorrow"]),
        (str(TODAY + 7 * DAY), ["Bins", "In a week"]),
    ]
    assert day["counts"]["coming_up"] == 4


def test_done_today(api):
    with api.setup() as make:
        laura = make.member("Laura")
        chore = make.chore(api.me, "Bins", start_date=TODAY - 2 * DAY)
        lauras = make.chore(laura, "Sheets")
        old = make.chore(api.me, "Old", start_date=TODAY - DAY)
        make.completion(old, TODAY - DAY, api.me)
        finished = follow_up(make, api.me, -1, "Buy tape")
        follow_up(make, api.me, -5, "Last week", follow_up_done=True, follow_up_done_at=NOW - 4 * DAY)
    ticked = api.ok("POST", f"/chores/{chore}/tick", {})["completions"]
    api.ok("POST", f"/chores/{lauras}/tick", {})
    api.ok("POST", f"/activities/{finished}/done", {"done": True})
    day = api.ok("GET", "/my-day")
    done = {i.get("name") or i["description"]: i for i in day["done_today"]}
    # What this member ticked, whoever it was assigned to. One row for one tick.
    assert set(done) == {"Bins", "Sheets", "Buy tape"}
    assert done["Bins"]["completion_ids"] == [c["id"] for c in ticked]
    assert day["counts"]["done_today"] == 3
    assert [i["name"] for i in day["today_items"]] == ["Old"]
