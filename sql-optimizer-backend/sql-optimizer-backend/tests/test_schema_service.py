from __future__ import annotations

import json

import pytest

from app.core.errors import ValidationError
from app.schemas.models import SqlDialect
from app.services.schema import SchemaService, _parse_schema_json, _validate_schema


class TestParseSchemaJson:
    def test_list_format(self):
        tables = [
            {
                "name": "users",
                "columns": [
                    {"name": "id", "data_type": "bigint", "is_primary_key": True}
                ],
            }
        ]
        result = _parse_schema_json(json.dumps(tables))
        assert len(result) == 1
        assert result[0].name == "users"

    def test_dict_format_with_tables_key(self):
        data = {
            "tables": [
                {
                    "name": "orders",
                    "columns": [{"name": "id", "data_type": "bigint"}],
                }
            ]
        }
        result = _parse_schema_json(json.dumps(data))
        assert result[0].name == "orders"

    def test_invalid_json_raises(self):
        with pytest.raises(ValidationError, match="not valid JSON"):
            _parse_schema_json("not json at all")

    def test_empty_list_raises(self):
        with pytest.raises(ValidationError, match="at least one table"):
            _parse_schema_json("[]")

    def test_non_list_raises(self):
        with pytest.raises(ValidationError):
            _parse_schema_json('"just a string"')


class TestValidateSchema:
    def _table(self, name="users", columns=None):
        from app.schemas.models import ColumnMetadata, TableMetadata

        return TableMetadata(
            name=name,
            columns=columns
            or [ColumnMetadata(name="id", data_type="bigint", is_primary_key=True)],
        )

    def test_valid_schema_no_errors(self):
        errors = _validate_schema([self._table()])
        assert errors == []

    def test_duplicate_table_names(self):
        errors = _validate_schema([self._table("users"), self._table("users")])
        assert any("Duplicate" in e for e in errors)

    def test_table_with_no_columns(self):
        from app.schemas.models import TableMetadata

        t = TableMetadata(name="empty", columns=[])
        errors = _validate_schema([t])
        assert any("no columns" in e for e in errors)

    def test_bad_fk_format(self):
        from app.schemas.models import ColumnMetadata, TableMetadata

        t = TableMetadata(
            name="orders",
            columns=[
                ColumnMetadata(
                    name="user_id",
                    data_type="bigint",
                    is_foreign_key=True,
                    references="bad_reference",  # missing dot
                )
            ],
        )
        errors = _validate_schema([t])
        assert any("FK reference" in e for e in errors)


class TestSampleSchema:
    def test_sample_returns_valid_schema(self):
        svc = SchemaService()
        schema = svc.get_sample()
        assert schema.id == "sample-schema-001"
        assert len(schema.tables) >= 3
        assert schema.dialect == SqlDialect.postgresql
