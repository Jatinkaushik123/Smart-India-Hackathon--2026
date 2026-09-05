"""SQLAlchemy engine, session factory and declarative base."""

from sqlalchemy import create_engine, text
from sqlalchemy.orm import DeclarativeBase, sessionmaker

from app.core.config import settings

_is_sqlite = settings.database_url.startswith("sqlite")

engine = create_engine(
    settings.database_url,
    connect_args={"check_same_thread": False} if _is_sqlite else {},
)


class Base(DeclarativeBase):
    """Declarative base for all ORM models."""


SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)


def get_db():
    """FastAPI dependency that yields a database session."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def _migrate_sqlite() -> None:
    """Additive column migrations for SQLite (create_all cannot add columns).

    Only runs when a column is missing, so it is safe on every startup and for
    fresh databases. Preserves all existing data.
    """
    if not _is_sqlite:
        return

    additions = {
        "works": {
            "source": "VARCHAR(200)",
            "source_record_id": "VARCHAR(200)",
            "data_quality_score": "FLOAT",
        },
        "alerts": {"history": "JSON"},
    }
    with engine.begin() as conn:
        for table, cols in additions.items():
            existing = {
                row[1]
                for row in conn.execute(text(f"PRAGMA table_info({table})")).fetchall()
            }
            for col, ddl in cols.items():
                if col not in existing:
                    conn.execute(text(f"ALTER TABLE {table} ADD COLUMN {col} {ddl}"))

        # Backfill provenance for rows imported before the columns existed:
        # real eSAKSHI rows have no sanctioned date; seeded mock rows always do.
        conn.execute(
            text(
                "UPDATE works SET source = CASE "
                "WHEN sanctioned_date IS NULL THEN 'esakshi_export' "
                "ELSE 'mock_seed' END "
                "WHERE source IS NULL"
            )
        )
        # Real eSAKSHI rows store their portal Work ID on the sanction order no
        # ("MPLAD-SAN-<Work ID>"); recover it as the source record id.
        conn.execute(
            text(
                "UPDATE works SET source_record_id = "
                "(SELECT replace(s.order_no, 'MPLAD-SAN-', '') FROM sanctions s "
                " WHERE s.work_id = works.id AND s.order_no LIKE 'MPLAD-SAN-%') "
                "WHERE source = 'esakshi_export' AND source_record_id IS NULL"
            )
        )


def init_db() -> None:
    """Create all tables + apply additive migrations. Safe on every startup."""
    from app import models  # noqa: F401  (register models)

    Base.metadata.create_all(bind=engine)
    _migrate_sqlite()