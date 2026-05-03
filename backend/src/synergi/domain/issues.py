"""Pure domain functions for issue management.

No I/O, no DB, no HTTP — just business logic.
"""

from dataclasses import dataclass
from uuid import UUID

from synergi.models import ActionType, Priority, Status


@dataclass(frozen=True)
class ActivityLogData:
    """Immutable data for an activity log entry to be created."""

    action: ActionType
    actor_id: UUID
    old_value: str | None = None
    new_value: str | None = None


def generate_issue_key(prefix: str, sequence: int) -> str:
    """Generate issue key from prefix and sequence number.

    pre: len(prefix) > 0
    pre: sequence >= 1
    post: __return__.startswith(prefix)
    post: "-" in __return__
    """
    return f"{prefix}-{sequence}"


def compute_issue_update_logs(
    actor_id: UUID,
    old_status: Status | None,
    new_status: Status | None,
    old_priority: Priority | None,
    new_priority: Priority | None,
) -> list[ActivityLogData]:
    """Compute what activity logs should be created for an issue update.

    Pure function: no side effects, just returns data.

    post: len(__return__) <= 2
    post: all(log.actor_id == actor_id for log in __return__)
    """
    logs: list[ActivityLogData] = []

    if new_status is not None and old_status != new_status:
        logs.append(
            ActivityLogData(
                action=ActionType.STATUS_CHANGED,
                actor_id=actor_id,
                old_value=old_status.value if old_status else None,
                new_value=new_status.value,
            )
        )

    if new_priority is not None and old_priority != new_priority:
        logs.append(
            ActivityLogData(
                action=ActionType.PRIORITY_CHANGED,
                actor_id=actor_id,
                old_value=old_priority.value if old_priority else None,
                new_value=new_priority.value,
            )
        )

    return logs


POSITION_GAP = 1000.0


def compute_new_position(
    above_position: float | None,
    below_position: float | None,
) -> float:
    """Compute a new position when inserting between two items.

    Convention: positions sort DESC, so a HIGHER value is visually HIGHER
    in the column. ``above_position`` is the neighbor immediately above
    the insertion slot (greater value); ``below_position`` is the
    neighbor immediately below (smaller value). ``None`` means the
    insertion is at the top or bottom of the column respectively.

    pre: above_position is None or above_position > 0
    pre: below_position is None or below_position > 0
    pre: (
        above_position is None
        or below_position is None
        or above_position > below_position
    )
    post: above_position is None or __return__ < above_position
    post: below_position is None or __return__ > below_position
    post: __return__ != 0
    """
    if above_position is None:
        if below_position is None:
            return POSITION_GAP
        # Inserting at the top: new value greater than everyone.
        return below_position + POSITION_GAP
    if below_position is None:
        # Inserting at the bottom: new value smaller than everyone.
        # Halve when we'd otherwise go non-positive — keeps values > 0
        # so the contract holds even after many bottom-inserts.
        if above_position > POSITION_GAP:
            return above_position - POSITION_GAP
        return above_position / 2
    return (above_position + below_position) / 2


def compute_assignment_logs(
    actor_id: UUID,
    old_assignee_id: UUID | None,
    new_assignee_id: UUID | None,
) -> list[ActivityLogData]:
    """Compute activity logs for assignment changes.

    Pure function: no side effects, just returns data.

    post: len(__return__) <= 1
    post: all(log.actor_id == actor_id for log in __return__)
    post: (old_assignee_id != new_assignee_id) or (len(__return__) == 0)
    """
    if old_assignee_id == new_assignee_id:
        return []

    if new_assignee_id is not None:
        return [
            ActivityLogData(
                action=ActionType.ASSIGNED,
                actor_id=actor_id,
                old_value=str(old_assignee_id) if old_assignee_id else None,
                new_value=str(new_assignee_id),
            )
        ]

    return [
        ActivityLogData(
            action=ActionType.UNASSIGNED,
            actor_id=actor_id,
            old_value=str(old_assignee_id) if old_assignee_id else None,
        )
    ]
