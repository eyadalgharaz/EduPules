"""Baseline: existing EduPules schema (database/001_schema.sql + 003_views.sql).

Revision ID: 0001_baseline
Revises:
Create Date: 2026-11-29
Owner team: integration

For an EXISTING database that already has this schema:
    alembic stamp 0001_baseline
For a NEW empty database:
    alembic upgrade head

This revision never inserts data. Development seeds live in database/dev-seeds/.
"""
from pathlib import Path

from alembic import op

revision = "0001_baseline"
down_revision = None
branch_labels = None
depends_on = None

_DB_DIR = Path(__file__).resolve().parents[3] / "database"


def upgrade() -> None:
    for name in ("001_schema.sql", "003_views.sql"):
        op.execute((_DB_DIR / name).read_text(encoding="utf-8"))


def downgrade() -> None:
    raise RuntimeError("The baseline cannot be downgraded automatically.")
