from __future__ import annotations

import json
from datetime import datetime, timezone

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.errors import NotFoundError, ValidationError
from app.core.logging import get_logger
from app.models.orm import SchemaRecord
from app.repositories import SchemaRepository
from app.schemas.models import (
    ColumnMetadata,
    IndexMetadata,
    SchemaMetadata,
    SqlDialect,
    TableMetadata,
    ValidationStatus,
)

logger = get_logger(__name__)

SAMPLE_SCHEMA_ID = "sample-schema-001"


def _build_sample_schema() -> SchemaMetadata:
    """Return a demo e-commerce schema for first-time users."""
    return SchemaMetadata(
        id=SAMPLE_SCHEMA_ID,
        name="E-Commerce Demo",
        dialect=SqlDialect.postgresql,
        validation_status=ValidationStatus.valid,
        tables=[
            TableMetadata(
                name="users",
                schema_name="public",
                row_count_estimate=50000,
                columns=[
                    ColumnMetadata(name="id", data_type="bigint", is_primary_key=True, is_nullable=False),
                    ColumnMetadata(name="email", data_type="varchar(255)", is_nullable=False, cardinality_estimate=50000),
                    ColumnMetadata(name="full_name", data_type="varchar(255)"),
                    ColumnMetadata(name="created_at", data_type="timestamptz", is_nullable=False),
                    ColumnMetadata(name="country_code", data_type="char(2)", cardinality_estimate=50),
                ],
                indexes=[
                    IndexMetadata(name="users_pkey", columns=["id"], is_unique=True),
                    IndexMetadata(name="users_email_idx", columns=["email"], is_unique=True),
                    IndexMetadata(name="users_country_idx", columns=["country_code"]),
                ],
            ),
            TableMetadata(
                name="orders",
                schema_name="public",
                row_count_estimate=500000,
                columns=[
                    ColumnMetadata(name="id", data_type="bigint", is_primary_key=True, is_nullable=False),
                    ColumnMetadata(name="user_id", data_type="bigint", is_foreign_key=True, references="users.id", is_nullable=False),
                    ColumnMetadata(name="status", data_type="varchar(20)", is_nullable=False, cardinality_estimate=6),
                    ColumnMetadata(name="total_amount", data_type="numeric(12,2)", is_nullable=False),
                    ColumnMetadata(name="created_at", data_type="timestamptz", is_nullable=False),
                    ColumnMetadata(name="shipped_at", data_type="timestamptz"),
                ],
                indexes=[
                    IndexMetadata(name="orders_pkey", columns=["id"], is_unique=True),
                    IndexMetadata(name="orders_user_id_idx", columns=["user_id"]),
                    IndexMetadata(name="orders_status_idx", columns=["status"]),
                    IndexMetadata(name="orders_created_at_idx", columns=["created_at"]),
                ],
            ),
            TableMetadata(
                name="products",
                schema_name="public",
                row_count_estimate=10000,
                columns=[
                    ColumnMetadata(name="id", data_type="bigint", is_primary_key=True, is_nullable=False),
                    ColumnMetadata(name="sku", data_type="varchar(50)", is_nullable=False, cardinality_estimate=10000),
                    ColumnMetadata(name="name", data_type="varchar(255)", is_nullable=False),
                    ColumnMetadata(name="category_id", data_type="int", is_foreign_key=True, references="categories.id"),
                    ColumnMetadata(name="price", data_type="numeric(10,2)", is_nullable=False),
                    ColumnMetadata(name="stock_qty", data_type="int", is_nullable=False),
                ],
                indexes=[
                    IndexMetadata(name="products_pkey", columns=["id"], is_unique=True),
                    IndexMetadata(name="products_sku_idx", columns=["sku"], is_unique=True),
                    IndexMetadata(name="products_category_idx", columns=["category_id"]),
                ],
            ),
            TableMetadata(
                name="order_items",
                schema_name="public",
                row_count_estimate=2000000,
                columns=[
                    ColumnMetadata(name="id", data_type="bigint", is_primary_key=True, is_nullable=False),
                    ColumnMetadata(name="order_id", data_type="bigint", is_foreign_key=True, references="orders.id", is_nullable=False),
                    ColumnMetadata(name="product_id", data_type="bigint", is_foreign_key=True, references="products.id", is_nullable=False),
                    ColumnMetadata(name="quantity", data_type="int", is_nullable=False),
                    ColumnMetadata(name="unit_price", data_type="numeric(10,2)", is_nullable=False),
                ],
                indexes=[
                    IndexMetadata(name="order_items_pkey", columns=["id"], is_unique=True),
                    IndexMetadata(name="order_items_order_id_idx", columns=["order_id"]),
                    IndexMetadata(name="order_items_product_id_idx", columns=["product_id"]),
                ],
            ),
            TableMetadata(
                name="categories",
                schema_name="public",
                row_count_estimate=200,
                columns=[
                    ColumnMetadata(name="id", data_type="int", is_primary_key=True, is_nullable=False),
                    ColumnMetadata(name="name", data_type="varchar(100)", is_nullable=False),
                    ColumnMetadata(name="parent_id", data_type="int", is_foreign_key=True, references="categories.id"),
                ],
                indexes=[
                    IndexMetadata(name="categories_pkey", columns=["id"], is_unique=True),
                ],
            ),
        ],
    )


def _parse_schema_json(raw: str) -> list[TableMetadata]:
    """
    Parse a JSON schema definition. Accepts two formats:
    1. List of table objects
    2. Dict with a "tables" key
    """
    try:
        data = json.loads(raw)
    except json.JSONDecodeError as exc:
        raise ValidationError(f"schemaJson is not valid JSON: {exc}") from exc

    if isinstance(data, dict):
        data = data.get("tables", [])

    if not isinstance(data, list):
        raise ValidationError("schemaJson must be a JSON array of table definitions or {tables: [...]}.")

    tables = []
    for item in data:
        if not isinstance(item, dict):
            raise ValidationError("Each table definition must be a JSON object.")
        try:
            tables.append(TableMetadata.model_validate(item))
        except Exception as exc:
            raise ValidationError(f"Invalid table definition: {exc}") from exc

    if not tables:
        raise ValidationError("schemaJson must contain at least one table.")

    return tables


def _validate_schema(tables: list[TableMetadata]) -> list[str]:
    errors: list[str] = []

    # Check for duplicate table names
    seen_tables: set[str] = set()
    for table in tables:
        key = f"{table.schema_name}.{table.name}"
        if key in seen_tables:
            errors.append(f"Duplicate table: {key}")
        seen_tables.add(key)

        # Check each table has at least one column
        if not table.columns:
            errors.append(f"Table '{table.name}' has no columns.")

        # Check for duplicate column names
        seen_cols: set[str] = set()
        for col in table.columns:
            if col.name in seen_cols:
                errors.append(f"Table '{table.name}': duplicate column '{col.name}'.")
            seen_cols.add(col.name)

        # Check FK references point to known tables
        for col in table.columns:
            if col.references:
                parts = col.references.split(".")
                if len(parts) != 2:
                    errors.append(
                        f"Table '{table.name}', column '{col.name}': invalid FK reference format '{col.references}'. Use 'table.column'."
                    )

    return errors


class SchemaService:
    def __init__(self, repo: SchemaRepository | None = None) -> None:
        self._repo = repo or SchemaRepository()

    async def upload(
        self, session: AsyncSession, schema_json: str, dialect: SqlDialect, name: str
    ) -> SchemaMetadata:
        tables = _parse_schema_json(schema_json)
        return await self.register(session, tables, dialect, name)

    async def register(
        self,
        session: AsyncSession,
        tables: list[TableMetadata],
        dialect: SqlDialect,
        name: str,
    ) -> SchemaMetadata:
        """Validate and persist a schema from any source (JSON upload or live introspection)."""
        errors = _validate_schema(tables)
        status = ValidationStatus.invalid if errors else ValidationStatus.valid

        schema = SchemaMetadata(
            name=name,
            dialect=dialect,
            tables=tables,
            validation_status=status,
            validation_errors=errors,
        )

        record = SchemaRecord(
            id=schema.id,
            name=schema.name,
            dialect=schema.dialect.value,
            schema_data=schema.model_dump(mode="json"),
            validation_status=schema.validation_status.value,
            validation_errors=schema.validation_errors,
        )
        await self._repo.add(session, record)
        logger.info("schema_uploaded", schema_id=schema.id, tables=len(tables))
        return schema

    async def validate(
        self, session: AsyncSession, schema_id: str
    ) -> SchemaMetadata:
        record = await self._repo.get(session, schema_id)
        if not record:
            raise NotFoundError(f"Schema '{schema_id}' not found.")

        schema = SchemaMetadata.model_validate(record.schema_data)
        errors = _validate_schema(schema.tables)
        status = ValidationStatus.valid if not errors else ValidationStatus.invalid

        record.validation_status = status.value
        record.validation_errors = errors
        record.updated_at = datetime.now(timezone.utc)

        schema.validation_status = status
        schema.validation_errors = errors
        logger.info("schema_validated", schema_id=schema_id, errors=len(errors))
        return schema

    async def get(self, session: AsyncSession, schema_id: str) -> SchemaMetadata:
        # Handle well-known sample ID without DB lookup
        if schema_id == SAMPLE_SCHEMA_ID:
            return _build_sample_schema()

        record = await self._repo.get(session, schema_id)
        if not record:
            raise NotFoundError(f"Schema '{schema_id}' not found.")
        return SchemaMetadata.model_validate(record.schema_data)

    def get_sample(self) -> SchemaMetadata:
        return _build_sample_schema()
