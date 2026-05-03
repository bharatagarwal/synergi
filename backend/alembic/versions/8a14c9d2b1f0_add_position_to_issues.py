"""add position to issues

Revision ID: 8a14c9d2b1f0
Revises: 0f5c64ec9439
Create Date: 2026-05-03 23:30:00.000000

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "8a14c9d2b1f0"
down_revision: str | Sequence[str] | None = "0f5c64ec9439"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    """Add position column and backfill from sequence so existing
    issues sort newest-first when ordered DESC by position."""
    op.add_column(
        "issues",
        sa.Column("position", sa.Float(), nullable=False, server_default="0.0"),
    )
    op.create_index("ix_issues_position", "issues", ["position"])

    # Backfill: position = sequence * 1000 so existing issues are spaced
    # out, preserving newest-first when sorted DESC.
    op.execute("UPDATE issues SET position = sequence * 1000.0")

    # Drop the server default — service supplies position on insert.
    with op.batch_alter_table("issues") as batch_op:
        batch_op.alter_column("position", server_default=None)


def downgrade() -> None:
    op.drop_index("ix_issues_position", table_name="issues")
    op.drop_column("issues", "position")
