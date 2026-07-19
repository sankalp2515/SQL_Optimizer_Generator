from __future__ import annotations

import pytest

from app.core.sql_safety import SqlSafetyError, validate_sql_safety


class TestSqlSafety:
    # ── Allowed queries ────────────────────────────────────────────────────
    def test_simple_select_passes(self):
        validate_sql_safety("SELECT * FROM users")

    def test_select_with_join_passes(self):
        validate_sql_safety(
            "SELECT u.id, o.total FROM users u JOIN orders o ON u.id = o.user_id"
        )

    def test_explain_passes(self):
        validate_sql_safety("EXPLAIN SELECT id FROM orders WHERE status = 'pending'")

    def test_cte_passes(self):
        validate_sql_safety(
            "WITH ranked AS (SELECT id, ROW_NUMBER() OVER () AS rn FROM users) "
            "SELECT * FROM ranked"
        )

    def test_select_with_comment_passes(self):
        validate_sql_safety("-- get all users\nSELECT * FROM users")

    # ── Blocked patterns ───────────────────────────────────────────────────
    @pytest.mark.parametrize(
        "sql",
        [
            "DROP TABLE users",
            "drop table users",
            "DROP DATABASE mydb",
            "DROP SCHEMA public",
            "TRUNCATE orders",
            "DELETE FROM users WHERE id = 1",
            "UPDATE users SET email = 'x' WHERE id = 1",
            "INSERT INTO users (email) VALUES ('x')",
            "ALTER TABLE users ADD COLUMN foo INT",
            "CREATE TABLE foo (id INT)",
            "GRANT ALL ON users TO app",
            "REVOKE SELECT ON users FROM app",
            "EXEC sp_help",
            "EXECUTE sp_who",
            "xp_cmdshell 'ls'",
            "sp_executesql N'SELECT 1'",
        ],
    )
    def test_blocked_pattern_raises(self, sql: str):
        with pytest.raises(SqlSafetyError):
            validate_sql_safety(sql)

    def test_multi_statement_raises(self):
        with pytest.raises(SqlSafetyError, match="Multi-statement"):
            validate_sql_safety("SELECT 1; SELECT 2")

    def test_empty_query_raises(self):
        with pytest.raises(SqlSafetyError):
            validate_sql_safety("")

    def test_comment_obscured_drop_blocked(self):
        with pytest.raises(SqlSafetyError):
            validate_sql_safety("SELECT 1; /* comment */ DROP TABLE users")

    def test_non_select_prefix_raises(self):
        with pytest.raises(SqlSafetyError):
            validate_sql_safety("SHOW TABLES")
