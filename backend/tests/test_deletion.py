from datetime import timedelta

from conftest import NOW, TODAY

from accountable import tables as t

DAY = timedelta(days=1)


def impact(api, path):
    return api.ok("GET", f"{path}/delete-impact")


def test_deleting_a_provider_keeps_its_contacts_and_projects(api):
    with api.setup() as make:
        provider = make.provider()
        contacts = [make.contact(name, provider_id=provider) for name in "abc"]
        make.project(api.me, provider_id=provider, contact_id=contacts[0])
        make.project(api.me, provider_id=provider)
        elsewhere = make.contact("d")
        make.project(api.me, contact_id=elsewhere)
    assert impact(api, f"/providers/{provider}") == {"contacts": 3, "projects": 2}
    api.ok("DELETE", f"/providers/{provider}", status=204)
    assert [p["provider_id"] for p in api.rows(t.people)] == [None] * 5
    assert [(p["provider_id"], p["contact_id"]) for p in api.rows(t.projects)] == [
        (None, None),
        (None, None),
        (None, elsewhere),
    ]


def test_deleting_a_contact_deletes_their_activities(api):
    with api.setup() as make:
        contact = make.contact()
        project = make.project(api.me, contact_id=contact)
        for _ in range(4):
            make.activity(api.me, person_id=contact)
        kept = make.activity(api.me, project_id=project)
    assert impact(api, f"/people/{contact}") == {"type": "contact", "activities": 4, "projects": 1}
    api.ok("DELETE", f"/people/{contact}", status=204)
    assert [a["id"] for a in api.rows(t.activities)] == [kept]
    assert api.rows(t.projects)[0]["contact_id"] is None


def test_deleting_a_project_deletes_its_activities(api):
    with api.setup() as make:
        project = make.project(api.me)
        make.activity(api.me, project_id=project, follow_up_date=TODAY, follow_up_for_id=api.me)
        make.activity(api.me, project_id=project)
    assert impact(api, f"/projects/{project}") == {"activities": 2}
    api.ok("DELETE", f"/projects/{project}", status=204)
    assert api.rows(t.activities) == api.rows(t.projects) == []


def test_deleting_a_chore_deletes_its_history(api):
    with api.setup() as make:
        chore = make.chore(api.me, start_date=TODAY - 5 * DAY)
        for n in range(3):
            make.completion(chore, TODAY - n * DAY, api.me)
    assert impact(api, f"/chores/{chore}") == {"completions": 3}
    api.ok("DELETE", f"/chores/{chore}", status=204)
    assert api.rows(t.chore_completions) == api.rows(t.chores) == []


def test_deleting_an_activity(api):
    with api.setup() as make:
        activity = make.activity(api.me, project_id=make.project(api.me))
    assert impact(api, f"/activities/{activity}") == {}
    api.ok("DELETE", f"/activities/{activity}", status=204)
    assert api.rows(t.activities) == []


# Household members


def household(api):
    """Marc has records of every kind. Laura can take them over."""
    with api.setup() as make:
        laura = make.member("Laura")
        projects = [make.project(api.me, "a"), make.project(api.me, "b", stage="Done", finish_date=TODAY)]
        chores = [make.chore(api.me) for _ in range(5)]
        make.completion(chores[0], TODAY, api.me)
        follow_up = {"follow_up_date": TODAY, "follow_up_for_id": api.me}
        open_ = make.activity(laura, project_id=projects[0], **follow_up)
        closed = make.activity(
            api.me, project_id=projects[0], **follow_up, follow_up_done=True, follow_up_done_at=NOW
        )
        # About Marc, so it goes with him, and isn't one of the follow-ups to hand over.
        make.activity(laura, person_id=api.me, **follow_up)
    return laura, open_, closed


def test_a_deleted_members_work_is_handed_over(api):
    laura, open_, closed = household(api)
    assert impact(api, f"/people/{api.me}") == {
        "type": "member",
        "projects": 2,
        "chores": 5,
        "follow_ups": 1,
        "activities": 1,
        "last_member": False,
    }
    api.ok("DELETE", f"/people/{api.me}", {"reassign_to": laura}, 204)
    assert {p["owner_id"] for p in api.rows(t.projects)} == {laura}
    assert {c["assignee_id"] for c in api.rows(t.chores)} == {laura}
    activities = {a["id"]: a for a in api.rows(t.activities)}
    assert set(activities) == {open_, closed}
    assert activities[open_]["follow_up_for_id"] == laura
    # Shown as "Former member"
    assert (activities[closed]["logged_by_id"], activities[closed]["follow_up_for_id"]) == (None, None)
    assert api.rows(t.chore_completions)[0]["done_by_id"] is None
    # The deleted member can no longer change anything
    api.fails(400, "POST", "/providers", {"name": "x", "trade": "Shop"})


def test_a_former_members_finished_follow_up_can_still_be_edited(api):
    laura, _, closed = household(api)
    api.ok("DELETE", f"/people/{api.me}", {"reassign_to": laura}, 204)
    api.as_member(laura)
    assert api.ok("PATCH", f"/activities/{closed}", {"description": "Edited"})["follow_up_for"] is None


def test_handover_needs_another_member(api):
    laura, *_ = household(api)
    with api.setup() as make:
        contact = make.contact()
    before = {table.name: api.rows(table) for table in t.metadata.sorted_tables}
    for body in [None, {}, {"reassign_to": None}, {"reassign_to": api.me}, {"reassign_to": contact}, {"reassign_to": 99}]:
        api.fails(400, "DELETE", f"/people/{api.me}", body)
    assert {table.name: api.rows(table) for table in t.metadata.sorted_tables} == before


def test_a_member_with_nothing_to_hand_over_can_just_be_deleted(api):
    with api.setup() as make:
        laura = make.member("Laura")
    api.ok("DELETE", f"/people/{laura}", status=204)


def test_the_last_member_cannot_be_deleted(api):
    with api.setup() as make:
        make.contact()
    assert impact(api, f"/people/{api.me}")["last_member"] is True
    api.fails(409, "DELETE", f"/people/{api.me}")
    assert len(api.rows(t.people)) == 2


def test_a_failure_part_way_changes_nothing(api, monkeypatch):
    from accountable import deletion

    laura, *_ = household(api)
    before = {table.name: api.rows(table) for table in t.metadata.sorted_tables}
    real = deletion._delete_row

    def fail(*args):
        real(*args)
        raise RuntimeError("Power cut")

    monkeypatch.setattr(deletion, "_delete_row", fail)
    api.client._transport.raise_server_exceptions = False
    api.fails(500, "DELETE", f"/people/{api.me}", {"reassign_to": laura})
    assert {table.name: api.rows(table) for table in t.metadata.sorted_tables} == before
