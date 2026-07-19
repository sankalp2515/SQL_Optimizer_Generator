# sql-optimizer-backend

Production-grade FastAPI backend for the SQL Optimizer Next.js frontend.

---

## Architecture

```
sql-optimizer-backend/
├── app/
│   ├── api/
│   │   └── v1/
│   │       ├── endpoints/         # One file per resource
│   │       │   ├── analytics.py
│   │       │   ├── health.py
│   │       │   ├── history.py
│   │       │   ├── optimize.py
│   │       │   ├── schema.py
│   │       │   └── settings.py
│   │       └── router.py          # Aggregates all routers under /api/v1
│   ├── core/
│   │   ├── config.py              # Pydantic-settings environment config
│   │   ├── database.py            # SQLAlchemy async engine + session factory
│   │   ├── errors.py              # Exception classes + FastAPI handlers
│   │   ├── init_db.py             # One-time table creation script
│   │   ├── logging.py             # structlog structured JSON logging
│   │   ├── sql_safety.py          # SQL allowlist / blocklist validator
│   │   └── telemetry.py           # OpenTelemetry / OTLP tracing
│   ├── models/
│   │   └── orm.py                 # SQLAlchemy ORM models
│   ├── schemas/
│   │   └── models.py              # Pydantic v2 request/response models
│   ├── services/
│   │   ├── analytics.py           # NL→SQL translation business logic
│   │   ├── history.py             # Query history retrieval
│   │   ├── llm.py                 # Anthropic API wrapper + retry logic
│   │   ├── optimization.py        # SQL optimization business logic
│   │   ├── schema.py              # Schema upload/validation/sample
│   │   └── settings.py            # App settings persistence
│   └── main.py                    # FastAPI app factory + lifespan
├── tests/
│   ├── conftest.py
│   ├── test_endpoints.py
│   ├── test_schema_service.py
│   └── test_sql_safety.py
├── Dockerfile
├── docker-compose.yml
├── requirements.txt
└── pyproject.toml
```

---

## Quick Start

### 1. Clone & configure

```bash
cp .env.example .env
# Edit .env and set ANTHROPIC_API_KEY
```

### 2. Run with Docker Compose (recommended)

```bash
docker compose up --build
```

The API is now available at `http://localhost:8000`.  
Swagger docs: `http://localhost:8000/docs`

### 3. Run locally (without Docker)

```bash
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt

# Start Postgres separately, then:
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

### 4. Run with optional Jaeger tracing

```bash
ENABLE_TELEMETRY=true docker compose --profile tracing up
# Jaeger UI: http://localhost:16686
```

---

## Environment Variables

| Variable | Default | Description |
|---|---|---|
| `DATABASE_URL` | `postgresql+asyncpg://postgres:postgres@db:5432/sql_optimizer` | Async Postgres URL |
| `ANTHROPIC_API_KEY` | *(required)* | Your Anthropic API key |
| `ANTHROPIC_MODEL` | `claude-opus-4-5` | Model to use for LLM calls |
| `ENVIRONMENT` | `development` | `development` / `staging` / `production` |
| `LOG_LEVEL` | `INFO` | Python log level |
| `ALLOWED_ORIGINS` | `http://localhost:3000,...` | Comma-separated CORS origins |
| `ENABLE_TELEMETRY` | `false` | Enable OpenTelemetry tracing |
| `OTLP_ENDPOINT` | `http://localhost:4317` | OTLP collector endpoint |

---

## API Reference

All endpoints are prefixed with `/api/v1`.

### Health

| Method | Path | Description |
|---|---|---|
| `GET` | `/health` | Liveness probe — always 200 |
| `GET` | `/ready` | Readiness probe — checks DB |

### Schema

| Method | Path | Description |
|---|---|---|
| `POST` | `/schema/upload` | Upload a JSON schema definition |
| `POST` | `/schema/validate` | Re-validate an uploaded schema |
| `GET` | `/schema/sample` | Return the built-in demo schema |

**Schema JSON format** (array of table objects):
```json
[
  {
    "name": "users",
    "schema_name": "public",
    "row_count_estimate": 50000,
    "columns": [
      { "name": "id", "data_type": "bigint", "is_primary_key": true },
      { "name": "email", "data_type": "varchar(255)", "is_nullable": false }
    ],
    "indexes": [
      { "name": "users_email_idx", "columns": ["email"], "is_unique": true }
    ]
  }
]
```

### SQL Optimization

| Method | Path | Description |
|---|---|---|
| `POST` | `/optimize/query` | Optimize a SQL query with LLM |
| `POST` | `/optimize/explain` | Generate an execution plan |
| `POST` | `/optimize/compare` | Compare before/after plans for a session |

### Natural Language Analytics

| Method | Path | Description |
|---|---|---|
| `POST` | `/analytics/query` | Translate a question to SQL |
| `POST` | `/analytics/execute` | "Execute" a previously generated query |

### History

| Method | Path | Description |
|---|---|---|
| `GET` | `/history` | List all history entries (desc) |
| `GET` | `/history/{id}` | Get a single history entry |

### Settings

| Method | Path | Description |
|---|---|---|
| `GET` | `/settings` | Get current app settings |
| `PUT` | `/settings` | Partial-update settings |

---

## SQL Safety Rules

The following SQL patterns are **blocked** (returns `400 UNSAFE_SQL`):

- `DROP TABLE/DATABASE/SCHEMA`
- `TRUNCATE`
- `DELETE FROM`
- `UPDATE … SET`
- `INSERT INTO`
- `ALTER TABLE`
- `CREATE TABLE`
- `GRANT` / `REVOKE`
- `EXEC` / `EXECUTE`
- `xp_*` / `sp_*` stored procedure calls
- Multi-statement SQL (semicolon-separated)

Only `SELECT`, `EXPLAIN`, and `WITH` (CTEs starting with SELECT) are permitted.

---

## LLM Data Privacy

The backend sends **only schema metadata** to the Anthropic API:

- Table names, column names, data types
- Primary key / foreign key flags
- Index names and covered columns
- Approximate row count estimates

**Never sent**: raw table rows, actual data values, user PII.

---

## Running Tests

```bash
pip install -r requirements.txt
pip install aiosqlite pytest-asyncio

pytest -v
```

Tests use an in-memory SQLite database — no Postgres required.

---

## Error Response Shape

All errors return:

```json
{
  "code": "NOT_FOUND",
  "message": "Schema 'abc-123' not found.",
  "detail": "Optional technical detail"
}
```

HTTP status codes: `400`, `404`, `422`, `500`, `503`.
