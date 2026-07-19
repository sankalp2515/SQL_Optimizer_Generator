#!/usr/bin/env python3
"""Export your database schema as SQLens-compatible JSON — locally.

Your credentials and data never leave your machine: this script connects
directly from your computer, reads only structure (no rows), and writes
a JSON file you paste into SQLens via Schema -> Upload.

Usage:
    python introspect.py "postgresql://user:pass@localhost:5432/mydb"
    python introspect.py "mysql://user:pass@localhost:3306/mydb"
    python introspect.py "sqlite:///path/to/db.sqlite"

Output: schema.json in the current directory (or pass -o out.json).

Requires: pip install sqlalchemy
  plus a driver: psycopg2-binary (Postgres) / pymysql (MySQL) / nothing (SQLite)
"""

from __future__ import annotations

import argparse
import json
import sys


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("url", help="database connection URL")
    parser.add_argument("-o", "--output", default="schema.json")
    args = parser.parse_args()

    try:
        from sqlalchemy import create_engine, inspect, text
    except ImportError:
        print("Missing dependency. Run:  pip install sqlalchemy", file=sys.stderr)
        return 1

    url = args.url
    # Normalize common scheme aliases to sync drivers.
    if url.startswith("postgres://"):
        url = "postgresql://" + url[len("postgres://"):]
    if url.startswith("mysql://"):
        url = "mysql+pymysql://" + url[len("mysql://"):]

    try:
        engine = create_engine(url)
        with engine.connect() as conn:
            insp = inspect(conn)
            is_postgres = conn.dialect.name == "postgresql"

            row_estimates: dict[str, int] = {}
            if is_postgres:
                rows = conn.execute(
                    text(
                        "SELECT relname, reltuples::bigint FROM pg_class "
                        "WHERE relkind = 'r' AND reltuples >= 0"
                    )
                )
                row_estimates = {name: max(int(n), 0) for name, n in rows}

            tables = []
            for table in insp.get_table_names():
                pk_cols = set(
                    insp.get_pk_constraint(table).get("constrained_columns") or []
                )
                fk_map: dict[str, str] = {}
                for fk in insp.get_foreign_keys(table):
                    ref_table = fk.get("referred_table")
                    ref_cols = fk.get("referred_columns") or []
                    for i, col in enumerate(fk.get("constrained_columns") or []):
                        if ref_table and i < len(ref_cols):
                            fk_map[col] = f"{ref_table}.{ref_cols[i]}"

                tables.append(
                    {
                        "name": table,
                        "columns": [
                            {
                                "name": c["name"],
                                "data_type": str(c["type"]).lower(),
                                "is_primary_key": c["name"] in pk_cols,
                                "is_foreign_key": c["name"] in fk_map,
                                "is_nullable": bool(c.get("nullable", True)),
                                "references": fk_map.get(c["name"]),
                            }
                            for c in insp.get_columns(table)
                        ],
                        "indexes": [
                            {
                                "name": ix.get("name") or f"{table}_idx",
                                "columns": [
                                    c for c in (ix.get("column_names") or []) if c
                                ],
                                "is_unique": bool(ix.get("unique", False)),
                            }
                            for ix in insp.get_indexes(table)
                        ],
                        "row_count_estimate": row_estimates.get(table),
                    }
                )
    except Exception as exc:
        print(f"Failed: {type(exc).__name__}: {exc}", file=sys.stderr)
        return 1

    if not tables:
        print("Connected, but found no tables.", file=sys.stderr)
        return 1

    with open(args.output, "w", encoding="utf-8") as fh:
        json.dump({"tables": tables}, fh, indent=2)

    print(f"Wrote {len(tables)} table(s) to {args.output}")
    print("Next: open SQLens -> Schema -> Upload, and paste the file contents.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
