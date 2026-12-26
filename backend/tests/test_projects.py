from datetime import timedelta

import pytest
from conftest import NOW, TODAY

from accountable import tables as t
from accountable.errors import AppError
from accountable.projects import (
    create_project,
    finish_status,
    is_late,
    is_on_time,
    is_over_budget,
    move_project,
    update_project,
)

DAY = timedelta(days=1)


def project(**values):
    defaults = {
        "stage": "Planned",
        "target_date": None,
        "finish_date": None,
        "budget_cents": 0,
        "actual_cost_cents": 0,
    }
    return defaults | values


@pytest.fixture
def marc(make):
    return make.member()


@pytest.fixture
def stage_entries(rows):
    return lambda: [r["description"] for r in rows(t.activities) if r["kind"] == "stage"]


@pytest.fixture
def order(rows):
    """Project ids in one column, top to bottom."""

    def read(stage):
        cards = [r for r in rows(t.projects) if r["stage"] == stage]
        return [r["id"] for r in sorted(cards, key=lambda r: (r["position"], r["id"]))]

    return read


# Late, on time and over budget, at their exact limits


def test_due_today_is_on_time_and_yesterday_is_late():
    assert not is_late(project(target_date=TODAY), TODAY)
    assert is_on_time(project(target_date=TODAY), TODAY)
    assert is_late(project(target_date=TODAY - DAY), TODAY)
    assert not is_on_time(project(target_date=TODAY - DAY), TODAY)


def test_no_target_date_is_neither_late_nor_on_time():
    assert not is_late(project(), TODAY)
    assert not is_on_time(project(), TODAY)


@pytest.mark.parametrize("stage", ["Done", "Dropped"])
def test_closed_projects_are_never_late(stage):
    assert not is_late(project(stage=stage, target_date=TODAY - DAY), TODAY)
    assert not is_on_time(project(stage=stage, target_date=TODAY + DAY), TODAY)


def test_over_budget_only_past_the_budget():
    assert not is_over_budget(project(budget_cents=1000, actual_cost_cents=1000))
    assert is_over_budget(project(budget_cents=1000, actual_cost_cents=1001))


def test_a_zero_budget_is_never_over():
    assert not is_over_budget(project(budget_cents=0, actual_cost_cents=5000))


def test_a_done_project_can_be_over_budget():
    assert is_over_budget(project(stage="Done", budget_cents=1000, actual_cost_cents=2000))


def test_finished_on_the_target_date_is_on_time_and_a_day_after_is_late():
    assert finish_status(project(stage="Done", target_date=TODAY, finish_date=TODAY)) == "on_time"
    assert finish_status(project(stage="Done", target_date=TODAY - DAY, finish_date=TODAY)) == "late"


def test_finished_without_a_target_date_is_neither():
    assert finish_status(project(stage="Done", finish_date=TODAY)) is None


def test_an_open_project_has_no_finish_status():
    assert finish_status(project(target_date=TODAY)) is None


# Moves


@pytest.fixture
def column(make, marc):
    return [make.project(marc, name, position=p) for name, p in [("a", 1000), ("b", 2000), ("c", 3000)]]


@pytest.mark.parametrize(
    ("position", "place"), [(500, 0), (1500, 1), (4000, 3)], ids=["top", "middle", "bottom"]
)
def test_a_card_stays_where_it_is_dropped(conn, make, marc, column, order, position, place):
    card = make.project(marc, "new", stage="Quoted")
    move_project(conn, card, "Idea", position, marc, NOW)
    assert order("Idea") == column[:place] + [card] + column[place:]


def test_a_card_can_move_to_an_empty_column(conn, marc, column, order):
    move_project(conn, column[0], "Dropped", 1000, marc, NOW)
    assert order("Dropped") == [column[0]]
    assert order("Idea") == column[1:]


def test_a_card_can_move_within_its_column(conn, marc, column, order, stage_entries):
    a, b, c = column
    move_project(conn, a, "Idea", 2500, marc, NOW)
    assert order("Idea") == [b, a, c]
    assert stage_entries() == []


def test_positions_that_get_too_close_are_renumbered_in_the_same_order(conn, make, marc, rows, order):
    a = make.project(marc, "a", position=1.0)
    b = make.project(marc, "b", position=1.0000001)
    card = make.project(marc, "card", stage="Quoted")
    move_project(conn, card, "Idea", 1.00000005, marc, NOW)
    assert order("Idea") == [a, card, b]
    positions = sorted(r["position"] for r in rows(t.projects))
    assert min(y - x for x, y in zip(positions, positions[1:])) >= 1


def test_one_stage_entry_for_each_stage_change(conn, marc, column, rows, stage_entries):
    move_project(conn, column[0], "Quoted", 1000, marc, NOW)
    update_project(conn, column[0], {"stage": "Planned"}, marc, NOW)
    update_project(conn, column[0], {"stage": "Planned", "name": "A"}, marc, NOW)
    assert stage_entries() == ["Moved from Idea to Quoted by Marc", "Moved from Quoted to Planned by Marc"]
    entry = rows(t.activities)[0]
    assert (entry["project_id"], entry["logged_by_id"], entry["occurred_at"]) == (column[0], marc, NOW)


def test_changing_stage_in_the_form_puts_the_card_at_the_bottom(conn, make, marc, column, order):
    card = make.project(marc, "card", stage="Quoted", position=1)
    update_project(conn, card, {"stage": "Idea"}, marc, NOW)
    assert order("Idea") == [*column, card]


def test_a_new_project_goes_to_the_bottom_without_a_stage_entry(conn, marc, column, order, stage_entries):
    card = create_project(conn, {"name": "new", "owner_id": marc, "stage": "Idea"}, marc, NOW)
    assert order("Idea") == [*column, card]
    assert stage_entries() == []


# Finish date


def finish(rows, project_id):
    row = next(r for r in rows(t.projects) if r["id"] == project_id)
    return row["target_date"], row["finish_date"]


def test_a_drag_to_done_sets_today_and_keeps_the_target(conn, make, marc, rows):
    card = make.project(marc, target_date=TODAY - 5 * DAY)
    move_project(conn, card, "Done", 1000, marc, NOW)
    assert finish(rows, card) == (TODAY - 5 * DAY, TODAY)


def test_an_edit_to_done_sets_today(conn, make, marc, rows):
    card = make.project(marc, target_date=TODAY)
    update_project(conn, card, {"stage": "Done"}, marc, NOW)
    assert finish(rows, card) == (TODAY, TODAY)


def test_a_project_added_as_done_is_finished_today(conn, marc, rows):
    card = create_project(conn, {"name": "Shelf", "owner_id": marc, "stage": "Done"}, marc, NOW)
    assert finish(rows, card) == (None, TODAY)


def test_the_finish_date_can_be_corrected(conn, make, marc, rows):
    card = make.project(marc, stage="Done", finish_date=TODAY)
    update_project(conn, card, {"finish_date": TODAY - 3 * DAY}, marc, NOW)
    assert finish(rows, card)[1] == TODAY - 3 * DAY


def test_the_finish_date_can_be_given_when_marking_done(conn, make, marc, rows):
    card = make.project(marc)
    update_project(conn, card, {"stage": "Done", "finish_date": TODAY - DAY}, marc, NOW)
    assert finish(rows, card)[1] == TODAY - DAY


def test_a_future_finish_date_is_refused(conn, make, marc):
    card = make.project(marc, stage="Done", finish_date=TODAY)
    with pytest.raises(AppError) as error:
        update_project(conn, card, {"finish_date": TODAY + DAY}, marc, NOW)
    assert error.value.status == 400


def test_a_done_project_must_keep_a_finish_date(conn, make, marc):
    card = make.project(marc, stage="Done", finish_date=TODAY)
    with pytest.raises(AppError):
        update_project(conn, card, {"finish_date": None}, marc, NOW)


def test_an_open_project_cannot_have_a_finish_date(conn, make, marc):
    card = make.project(marc)
    with pytest.raises(AppError):
        update_project(conn, card, {"finish_date": TODAY}, marc, NOW)


def test_leaving_done_clears_the_finish_date_and_keeps_the_target(conn, make, marc, rows):
    card = make.project(marc, stage="Done", target_date=TODAY - DAY, finish_date=TODAY)
    move_project(conn, card, "In progress", 1000, marc, NOW)
    assert finish(rows, card) == (TODAY - DAY, None)


def test_a_reorder_within_done_keeps_the_finish_date(conn, make, marc, rows):
    card = make.project(marc, stage="Done", finish_date=TODAY - 9 * DAY)
    move_project(conn, card, "Done", 50, marc, NOW)
    assert finish(rows, card)[1] == TODAY - 9 * DAY


# Provider and contact


def test_the_contact_must_belong_to_the_provider(conn, make, marc, rows):
    aigua, volt = make.provider(), make.provider("Volt")
    joana = make.contact(provider_id=aigua)
    with pytest.raises(AppError) as error:
        create_project(
            conn, {"name": "Tap", "owner_id": marc, "stage": "Idea", "provider_id": volt, "contact_id": joana}, marc, NOW
        )
    assert error.value.status == 400
    card = create_project(
        conn, {"name": "Tap", "owner_id": marc, "stage": "Idea", "provider_id": aigua, "contact_id": joana}, marc, NOW
    )
    with pytest.raises(AppError):
        update_project(conn, card, {"provider_id": volt}, marc, NOW)


def test_any_provider_contact_is_allowed_without_a_provider(conn, make, marc):
    joana = make.contact(provider_id=make.provider())
    create_project(conn, {"name": "Tap", "owner_id": marc, "stage": "Idea", "contact_id": joana}, marc, NOW)


def test_a_household_member_cannot_be_the_contact_or_a_contact_the_owner(conn, make, marc):
    joana = make.contact()
    with pytest.raises(AppError):
        create_project(conn, {"name": "Tap", "owner_id": marc, "stage": "Idea", "contact_id": marc}, marc, NOW)
    with pytest.raises(AppError):
        create_project(conn, {"name": "Tap", "owner_id": joana, "stage": "Idea"}, marc, NOW)
