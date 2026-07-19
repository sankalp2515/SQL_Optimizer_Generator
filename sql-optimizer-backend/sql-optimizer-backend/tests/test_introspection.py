from __future__ import annotations

import sqlite3

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import StaticPool
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from app.core.database import Base, get_db
from app.core.errors import ValidationError
from app.schemas.models import SqlDialect
from app.services.introspection import introspect_database, normalize_connection_url

_engine = create_async_engine(
    "sqlite+aiosqlite:///:memory:",
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
_sessions = async_sessionmaker(bind=_engine, class_=AsyncSession, expire_on_commit=False)


async def _override_get_db():
    async with _sessions() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise


@pytest.fixture(scope="module", autouse=True)
def _tables():
    import asyncio

    async def _create():
        async with _engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)

    asyncio.get_event_loop().run_until_complete(_create())


@pytest.fixture
def client():
    from app.main import create_app

    app = create_app()
    app.dependency_overrides[get_db] = _override_get_db
    with TestClient(app, raise_server_exceptions=False) as c:
        yield c


class TestNormalizeUrl:
    def test_postgres_alias(self):
        url, dialect = normalize_connection_url("postgres://u:p@h:5432/db")
        assert url == "postgresql+asyncpg://u:p@h:5432/db"
        assert dialect == SqlDialect.postgresql

    def test_postgresql(self):
        url, dialect = normalize_connection_url("postgresql://u:p@h/db")
        assert url.startswith("postgresql+asyncpg://")
        assert dialect == SqlDialect.postgresql

    def test_sqlite(self):
        url, dialect = normalize_connection_url("sqlite:///some.db")
        assert url == "sqlite+aiosqlite:///some.db"
        assert dialect == SqlDialect.sqlite

    def test_rejects_unknown_scheme(self):
        with pytest.raises(ValidationError):
            normalize_connection_url("mongodb://h/db")

    def test_rejects_garbage(self):
        with pytest.raises(ValidationError):
            normalize_connection_url("not a url at all")


class TestIntrospectDatabase:
    @pytest.fixture
    def sqlite_db(self, tmp_path):
        path = tmp_path / "shop.db"
        conn = sqlite3.connect(path)
        conn.executescript(
            """
            CREATE TABLE customers (
                id INTEGER PRIMARY KEY,
                email TEXT NOT NULL
            );
            CREATE UNIQUE INDEX customers_email_idx ON customers(email);
            CREATE TABLE orders (
                id INTEGER PRIMARY KEY,
                customer_id INTEGER NOT NULL REFERENCES customers(id),
                total NUMERIC
            );
            """
        )
        conn.commit()
        conn.close()
        return path

    async def test_introspects_tables_columns_fks_indexes(self, sqlite_db):
        tables, dialect = await introspect_database(f"sqlite:///{sqlite_db}")
        assert dialect == SqlDialect.sqlite
        by_name = {t.name: t for t in tables}
        assert set(by_name) == {"customers", "orders"}

        customers = by_name["customers"]
        cols = {c.name: c for c in customers.columns}
        assert cols["id"].is_primary_key
        assert not cols["email"].is_nullable
        assert any(ix.name == "customers_email_idx" and ix.is_unique for ix in customers.indexes)

        orders = by_name["orders"]
        fk_col = next(c for c in orders.columns if c.name == "customer_id")
        assert fk_col.is_foreign_key
        assert fk_col.references == "customers.id"

    async def test_empty_database_rejected(self, tmp_path):
        path = tmp_path / "empty.db"
        sqlite3.connect(path).close()
        with pytest.raises(ValidationError, match="no tables"):
            await introspect_database(f"sqlite:///{path}")


class TestIntrospectEndpoint:
    def test_introspect_endpoint_persists_schema(self, client, tmp_path):
        path = tmp_path / "api.db"
        conn = sqlite3.connect(path)
        conn.execute("CREATE TABLE items (id INTEGER PRIMARY KEY, label TEXT)")
        conn.commit()
        conn.close()

        r = client.post(
            "/api/v1/schema/introspect",
            json={"connectionString": f"sqlite:///{path}", "name": "My live DB"},
        )
        assert r.status_code == 200
        body = r.json()
        assert body["name"] == "My live DB"
        assert body["validationStatus"] == "valid"
        assert body["tables"][0]["name"] == "items"

        # The imported schema is retrievable (persisted), proving the
        # connection string itself was not needed after introspection.
        val = client.post("/api/v1/schema/validate", json={"schemaId": body["id"]})
        assert val.status_code == 200

    def test_introspect_endpoint_rejects_bad_scheme(self, client):
        r = client.post(
            "/api/v1/schema/introspect",
            json={"connectionString": "mongodb://nope/db"},
        )
        assert r.status_code == 400


class TestLiveExplainFallback:
    def test_optimize_falls_back_when_live_unreachable(self, client):
        from unittest.mock import patch

        from app.schemas.models import LLMOptimizationResponse

        mock = LLMOptimizationResponse(
            query="SELECT id FROM users",
            explanation="test",
            estimated_cost_reduction_pct=10.0,
        )
        with patch("app.services.llm.LLMService.optimize_query", return_value=mock):
            r = client.post(
                "/api/v1/optimize/query",
                json={
                    "queryText": "SELECT * FROM users",
                    "schemaId": "sample-schema-001",
                    "dialect": "postgresql",
                    "liveConnectionString": "sqlite:///nonexistent-live.db",
                },
            )
        assert r.status_code == 200
        body = r.json()
        assert body["planSource"] == "estimated"
        assert "Live EXPLAIN unavailable" in (body["planMessage"] or "")
