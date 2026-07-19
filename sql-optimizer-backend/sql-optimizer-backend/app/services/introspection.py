"""Live database introspection: connect, read the catalog, discard.

Security contract:
- The connection string is used for ONE introspection pass and never
  persisted — not in the database, not in logs.
- Only structure is read (tables, columns, keys, indexes, row estimates).
  No user data is ever selected.
"""

from __future__ import annotations

import asyncio
import re

from sqlalchemy import inspect, text
from sqlalchemy.engine import Connection
from sqlalchemy.ext.asyncio import create_async_engine

from app.core.errors import ValidationError
from app.core.logging import get_logger
from app.schemas.models import (
    ColumnMetadata,
    IndexMetadata,
    SqlDialect,
    TableMetadata,
)

logger = get_logger(__name__)

CONNECT_TIMEOUT_S = 10

# scheme → (normalized async driver prefix, dialect)
_SCHEME_MAP: dict[str, tuple[str, SqlDialect]] = {
    "postgres": ("postgresql+asyncpg", SqlDialect.postgresql),
    "postgresql": ("postgresql+asyncpg", SqlDialect.postgresql),
    "postgresql+asyncpg": ("postgresql+asyncpg", SqlDialect.postgresql),
    "sqlite": ("sqlite+aiosqlite", SqlDialect.sqlite),
    "sqlite+aiosqlite": ("sqlite+aiosqlite", SqlDialect.sqlite),
}


def normalize_connection_url(raw: str) -> tuple[str, SqlDialect]:
    """Validate the URL scheme and normalize it to an async driver."""
    raw = raw.strip()
    match = re.match(r"^([a-zA-Z0-9+]+)://", raw)
    if not match:
        raise ValidationError(
            "Invalid connection string. Expected e.g. "
            "postgresql://user:pass@host:5432/dbname"
        )
    scheme = match.group(1).lower()
    if scheme not in _SCHEME_MAP:
        raise ValidationError(
            f"Unsupported database scheme '{scheme}'. "
            "Supported: postgresql://, sqlite://"
        )
    prefix, dialect = _SCHEME_MAP[scheme]
    return prefix + raw[len(scheme) :], dialect


def _collect_tables(sync_conn: Connection) -> list[TableMetadata]:
    """Runs on a sync connection via run_sync — reads catalog metadata only."""
    insp = inspect(sync_conn)
    is_postgres = sync_conn.dialect.name == "postgresql"

    # Row-count estimates from pg_class (free, no table scans)
    row_estimates: dict[str, int] = {}
    if is_postgres:
        rows = sync_conn.execute(
            text(
                "SELECT relname, reltuples::bigint FROM pg_class "
                "WHERE relkind = 'r' AND reltuples >= 0"
            )
        )
        row_estimates = {name: max(int(est), 0) for name, est in rows}

    tables: list[TableMetadata] = []
    for table_name in insp.get_table_names():
        pk_cols = set(insp.get_pk_constraint(table_name).get("constrained_columns") or [])

        fk_map: dict[str, str] = {}
        for fk in insp.get_foreign_keys(table_name):
            referred = fk.get("referred_table")
            referred_cols = fk.get("referred_columns") or []
            for i, col in enumerate(fk.get("constrained_columns") or []):
                if referred and i < len(referred_cols):
                    fk_map[col] = f"{referred}.{referred_cols[i]}"

        columns = [
            ColumnMetadata(
                name=col["name"],
                data_type=str(col["type"]).lower(),
                is_primary_key=col["name"] in pk_cols,
                is_foreign_key=col["name"] in fk_map,
                is_nullable=bool(col.get("nullable", True)),
                references=fk_map.get(col["name"]),
            )
            for col in insp.get_columns(table_name)
        ]

        indexes = [
            IndexMetadata(
                name=idx.get("name") or f"{table_name}_idx",
                columns=[c for c in (idx.get("column_names") or []) if c],
                is_unique=bool(idx.get("unique", False)),
            )
            for idx in insp.get_indexes(table_name)
        ]

        tables.append(
            TableMetadata(
                name=table_name,
                schema_name="public" if is_postgres else "main",
                columns=columns,
                indexes=indexes,
                row_count_estimate=row_estimates.get(table_name),
            )
        )
    return tables


async def introspect_database(connection_string: str) -> tuple[list[TableMetadata], SqlDialect]:
    """Connect, read schema metadata, and dispose the connection entirely."""
    url, dialect = normalize_connection_url(connection_string)

    connect_args = {}
    if dialect == SqlDialect.postgresql:
        connect_args["timeout"] = CONNECT_TIMEOUT_S

    engine = create_async_engine(url, pool_pre_ping=False, connect_args=connect_args)
    try:
        async with engine.connect() as conn:
            tables = await asyncio.wait_for(
                conn.run_sync(_collect_tables), timeout=60
            )
    except ValidationError:
        raise
    except asyncio.TimeoutError as exc:
        raise ValidationError("Database introspection timed out after 60s.") from exc
    except Exception as exc:
        # Never echo the connection string back — it contains credentials.
        raise ValidationError(
            f"Could not connect or introspect: {type(exc).__name__}: {exc}"
        ) from exc
    finally:
        await engine.dispose()

    if not tables:
        raise ValidationError("Connected successfully, but found no tables.")

    logger.info("database_introspected", dialect=dialect.value, tables=len(tables))
    return tables, dialect
