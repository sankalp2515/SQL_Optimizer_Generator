from __future__ import annotations

import re

# Patterns that must be blocked
_BLOCKED_PATTERNS: list[re.Pattern[str]] = [
    re.compile(r"\bDROP\s+TABLE\b", re.IGNORECASE),
    re.compile(r"\bDROP\s+DATABASE\b", re.IGNORECASE),
    re.compile(r"\bDROP\s+SCHEMA\b", re.IGNORECASE),
    re.compile(r"\bTRUNCATE\b", re.IGNORECASE),
    re.compile(r"\bDELETE\s+FROM\b", re.IGNORECASE),
    re.compile(r"\bUPDATE\s+\w[\w.]*\s+SET\b", re.IGNORECASE),
    re.compile(r"\bINSERT\s+INTO\b", re.IGNORECASE),
    re.compile(r"\bALTER\s+TABLE\b", re.IGNORECASE),
    re.compile(r"\bCREATE\s+TABLE\b", re.IGNORECASE),
    re.compile(r"\bGRANT\b", re.IGNORECASE),
    re.compile(r"\bREVOKE\b", re.IGNORECASE),
    re.compile(r"\bEXEC\b(?!\w)", re.IGNORECASE),
    re.compile(r"\bEXECUTE\b", re.IGNORECASE),
    re.compile(r"\bxp_\w+", re.IGNORECASE),
    re.compile(r"\bsp_\w+", re.IGNORECASE),
]

# Allowed statement prefixes
_ALLOWED_PREFIXES: tuple[str, ...] = ("SELECT", "EXPLAIN", "WITH")


class SqlSafetyError(Exception):
    def __init__(self, message: str, pattern: str = "") -> None:
        super().__init__(message)
        self.pattern = pattern


def _strip_comments(sql: str) -> str:
    """Remove single-line and block comments."""
    # Remove block comments
    sql = re.sub(r"/\*.*?\*/", " ", sql, flags=re.DOTALL)
    # Remove single-line comments
    sql = re.sub(r"--[^\n]*", " ", sql)
    return sql


def validate_sql_safety(sql: str) -> None:
    """
    Validate that SQL is safe to execute (SELECT/EXPLAIN only).
    Raises SqlSafetyError with a descriptive message on violation.
    """
    if not sql or not sql.strip():
        raise SqlSafetyError("SQL query cannot be empty.")

    cleaned = _strip_comments(sql)

    # Check for multi-statement SQL (semicolons mid-query)
    # Allow trailing semicolons but not multiple statements
    statements = [s.strip() for s in cleaned.split(";") if s.strip()]
    if len(statements) > 1:
        raise SqlSafetyError(
            "Multi-statement SQL is not allowed. Submit one query at a time.",
            pattern="MULTI_STATEMENT",
        )

    # Check blocked patterns
    for pattern in _BLOCKED_PATTERNS:
        match = pattern.search(cleaned)
        if match:
            raise SqlSafetyError(
                f"SQL contains a disallowed operation: '{match.group()}'. "
                "Only SELECT queries and EXPLAIN are permitted.",
                pattern=match.group().upper(),
            )

    # Ensure query starts with an allowed prefix
    first_token = cleaned.strip().split()[0].upper() if cleaned.strip().split() else ""
    if first_token not in _ALLOWED_PREFIXES:
        raise SqlSafetyError(
            f"SQL must begin with SELECT, EXPLAIN, or WITH. Got '{first_token}'.",
            pattern=first_token,
        )
