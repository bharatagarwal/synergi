"""Property-based tests for domain logic using Hypothesis."""

from uuid import UUID, uuid4

from hypothesis import given
from hypothesis import strategies as st

from synergi.domain.issues import (
    POSITION_GAP,
    ActivityLogData,
    compute_assignment_logs,
    compute_issue_update_logs,
    compute_new_position,
    generate_issue_key,
)
from synergi.models import ActionType, Priority, Status


class TestGenerateIssueKey:
    @given(
        prefix=st.text(
            min_size=1,
            max_size=10,
            alphabet=st.characters(whitelist_categories=("Lu",)),
        ),
        sequence=st.integers(min_value=1, max_value=1_000_000),
    )
    def test_format_is_prefix_dash_sequence(self, prefix: str, sequence: int) -> None:
        key = generate_issue_key(prefix, sequence)
        assert key == f"{prefix}-{sequence}"

    @given(sequence=st.integers(min_value=1, max_value=1_000_000))
    def test_with_syn_prefix(self, sequence: int) -> None:
        key = generate_issue_key("SYN", sequence)
        assert key.startswith("SYN-")
        assert key.split("-")[1] == str(sequence)


class TestComputeIssueUpdateLogs:
    @given(actor_id=st.uuids())
    def test_no_changes_returns_empty(self, actor_id: UUID) -> None:
        logs = compute_issue_update_logs(
            actor_id=actor_id,
            old_status=Status.TODO,
            new_status=None,
            old_priority=Priority.P1,
            new_priority=None,
        )
        assert logs == []

    @given(actor_id=st.uuids())
    def test_same_values_returns_empty(self, actor_id: UUID) -> None:
        logs = compute_issue_update_logs(
            actor_id=actor_id,
            old_status=Status.TODO,
            new_status=Status.TODO,
            old_priority=Priority.P1,
            new_priority=Priority.P1,
        )
        assert logs == []

    @given(
        actor_id=st.uuids(),
        old_status=st.sampled_from(Status),
        new_status=st.sampled_from(Status),
    )
    def test_status_change_logs_correctly(
        self, actor_id: UUID, old_status: Status, new_status: Status
    ) -> None:
        logs = compute_issue_update_logs(
            actor_id=actor_id,
            old_status=old_status,
            new_status=new_status,
            old_priority=Priority.P1,
            new_priority=None,
        )
        if old_status == new_status:
            assert len(logs) == 0
        else:
            assert len(logs) == 1
            assert logs[0].action == ActionType.STATUS_CHANGED
            assert logs[0].old_value == old_status.value
            assert logs[0].new_value == new_status.value
            assert logs[0].actor_id == actor_id

    @given(
        actor_id=st.uuids(),
        old_priority=st.sampled_from(Priority),
        new_priority=st.sampled_from(Priority),
    )
    def test_priority_change_logs_correctly(
        self, actor_id: UUID, old_priority: Priority, new_priority: Priority
    ) -> None:
        logs = compute_issue_update_logs(
            actor_id=actor_id,
            old_status=Status.TODO,
            new_status=None,
            old_priority=old_priority,
            new_priority=new_priority,
        )
        if old_priority == new_priority:
            assert len(logs) == 0
        else:
            assert len(logs) == 1
            assert logs[0].action == ActionType.PRIORITY_CHANGED
            assert logs[0].old_value == old_priority.value
            assert logs[0].new_value == new_priority.value

    @given(
        actor_id=st.uuids(),
        old_status=st.sampled_from(Status),
        new_status=st.sampled_from(Status),
        old_priority=st.sampled_from(Priority),
        new_priority=st.sampled_from(Priority),
    )
    def test_both_changes_produce_two_logs(
        self,
        actor_id: UUID,
        old_status: Status,
        new_status: Status,
        old_priority: Priority,
        new_priority: Priority,
    ) -> None:
        logs = compute_issue_update_logs(
            actor_id=actor_id,
            old_status=old_status,
            new_status=new_status,
            old_priority=old_priority,
            new_priority=new_priority,
        )
        expected_count = 0
        if old_status != new_status:
            expected_count += 1
        if old_priority != new_priority:
            expected_count += 1
        assert len(logs) == expected_count


class TestComputeAssignmentLogs:
    @given(actor_id=st.uuids(), assignee_id=st.uuids())
    def test_same_assignee_returns_empty(
        self, actor_id: UUID, assignee_id: UUID
    ) -> None:
        logs = compute_assignment_logs(actor_id, assignee_id, assignee_id)
        assert logs == []

    @given(actor_id=st.uuids())
    def test_none_to_none_returns_empty(self, actor_id: UUID) -> None:
        logs = compute_assignment_logs(actor_id, None, None)
        assert logs == []

    @given(actor_id=st.uuids(), new_assignee=st.uuids())
    def test_assign_from_none(self, actor_id: UUID, new_assignee: UUID) -> None:
        logs = compute_assignment_logs(actor_id, None, new_assignee)
        assert len(logs) == 1
        assert logs[0].action == ActionType.ASSIGNED
        assert logs[0].old_value is None
        assert logs[0].new_value == str(new_assignee)

    @given(actor_id=st.uuids(), old_assignee=st.uuids())
    def test_unassign_to_none(self, actor_id: UUID, old_assignee: UUID) -> None:
        logs = compute_assignment_logs(actor_id, old_assignee, None)
        assert len(logs) == 1
        assert logs[0].action == ActionType.UNASSIGNED
        assert logs[0].old_value == str(old_assignee)
        assert logs[0].new_value is None

    @given(
        actor_id=st.uuids(),
        old_assignee=st.uuids(),
        new_assignee=st.uuids(),
    )
    def test_reassign(
        self, actor_id: UUID, old_assignee: UUID, new_assignee: UUID
    ) -> None:
        if old_assignee == new_assignee:
            return  # Skip, covered by same_assignee test
        logs = compute_assignment_logs(actor_id, old_assignee, new_assignee)
        assert len(logs) == 1
        assert logs[0].action == ActionType.ASSIGNED
        assert logs[0].old_value == str(old_assignee)
        assert logs[0].new_value == str(new_assignee)


class TestComputeNewPosition:
    def test_empty_column_returns_default(self) -> None:
        assert compute_new_position(None, None) == POSITION_GAP

    def test_top_insert_above_existing(self) -> None:
        # No item above, one item below at 1000 → new is above (greater).
        result = compute_new_position(None, 1000.0)
        assert result > 1000.0
        assert result == 1000.0 + POSITION_GAP

    def test_bottom_insert_below_existing(self) -> None:
        # Item above at 5000, no item below → new is below (smaller).
        result = compute_new_position(5000.0, None)
        assert result < 5000.0

    def test_bottom_insert_when_above_is_small(self) -> None:
        # Halving keeps the value positive even when above is tiny.
        result = compute_new_position(1.0, None)
        assert result > 0
        assert result < 1.0

    def test_midpoint_between_neighbors(self) -> None:
        # Two neighbors → exact midpoint.
        result = compute_new_position(2000.0, 1000.0)
        assert result == 1500.0

    @given(
        below=st.floats(
            min_value=1.0, max_value=1e9, allow_nan=False, allow_infinity=False
        )
    )
    def test_top_insert_yields_greater(self, below: float) -> None:
        assert compute_new_position(None, below) > below

    @given(
        above=st.floats(
            min_value=POSITION_GAP + 1.0,
            max_value=1e9,
            allow_nan=False,
            allow_infinity=False,
        )
    )
    def test_bottom_insert_yields_smaller_when_safe(self, above: float) -> None:
        result = compute_new_position(above, None)
        assert result < above
        assert result > 0

    @given(
        gap=st.floats(
            min_value=2.0, max_value=1e9, allow_nan=False, allow_infinity=False
        ),
        below_offset=st.floats(
            min_value=1.0, max_value=1e8, allow_nan=False, allow_infinity=False
        ),
    )
    def test_midpoint_strictly_between(self, gap: float, below_offset: float) -> None:
        below = below_offset
        above = below + gap
        result = compute_new_position(above, below)
        assert below < result < above


class TestActivityLogData:
    def test_is_immutable(self) -> None:
        log = ActivityLogData(action=ActionType.CREATED, actor_id=uuid4())
        try:
            log.action = ActionType.COMMENTED  # type: ignore[misc]
            raise AssertionError("Should have raised")
        except AttributeError:
            pass  # Expected - frozen dataclass
