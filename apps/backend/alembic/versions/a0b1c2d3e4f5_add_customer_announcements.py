"""add shared customer announcements

Revision ID: a0b1c2d3e4f5
Revises: 9d0e1f2a3b4c
Create Date: 2026-11-29
"""

from alembic import op
import sqlalchemy as sa


revision = "a0b1c2d3e4f5"
down_revision = "9d0e1f2a3b4c"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "customer_announcements",
        sa.Column("id", sa.String(length=64), nullable=False),
        sa.Column("emoji", sa.String(length=8), server_default="", nullable=False),
        sa.Column("image", sa.Text(), server_default="", nullable=False),
        sa.Column("text", sa.String(length=120), nullable=False),
        sa.Column("active", sa.Boolean(), server_default=sa.true(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=True),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_customer_announcements_active", "customer_announcements", ["active"])


def downgrade():
    op.drop_index("ix_customer_announcements_active", table_name="customer_announcements")
    op.drop_table("customer_announcements")
