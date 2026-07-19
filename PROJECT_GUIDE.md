# SQLens — The Complete Project Guide

*This document explains everything about the project in plain language: what it is,
why each piece exists, how data flows through it, and how to talk about it. If you
read only one document, read this one.*

---

## 1. What is this project, in one paragraph?

SQLens is a web application that makes slow SQL queries fast using an AI model, and
lets non-technical people query databases in plain English. You give it the *structure*
of your database (never the data), paste a slow query, and it returns a rewritten
faster query with an explanation, index recommendations, risk warnings, and execution
plan comparisons. It can also connect to a real PostgreSQL database to show genuine
planner costs instead of estimates.

**The elevator pitch:** "A junior DBA you can ask anything — that never sees your data."

## 2. Why does it exist? (the problem)

1. **Most developers can write SQL that works, but not SQL that's fast.** Query tuning
   (index design, join order, avoiding `SELECT *`) is a specialist skill. Teams without
   a DBA ship slow queries and pay for them in cloud bills and user experience.
2. **Non-technical people can't query databases at all.** Every "how many orders last
   week?" becomes a ticket for an engineer.
3. **LLMs can do both — but you can't blindly trust them with a database.** An LLM
   given database access could generate destructive SQL. The core engineering problem
   this project solves is *using an LLM safely*: schema-only context, and validation of
   every piece of SQL both entering and leaving the model.

## 3. The three user flows

### Flow A — Optimize (the main event)
1. User picks a schema (built-in sample, uploaded JSON, or live-imported).
2. User pastes a SQL query into the Monaco editor.
3. Frontend runs a client-side safety pre-check (instant feedback badge).
4. Backend validates safety again (server-side, authoritative), sends the query +
   schema *metadata* to Llama 3.3 70B via Groq, and validates the returned SQL a
   third time.
5. Response: optimized SQL, explanation, confidence score, risk flags, index
   suggestions with `CREATE INDEX` statements, business impact estimates, and
   before/after execution plans.

### Flow B — Analytics (English → SQL)
1. User types a question: "Which customers spent the most last quarter?"
2. The LLM translates it to a `SELECT` query using the schema, explains its reasoning
   step by step (intent → tables → joins → safety → syntax), and generates plausible
   sample rows so the result table isn't empty.
3. The generated SQL passes the same safety validator before the user ever sees it.

### Flow C — Bring your own database (three privacy tiers)
- **Offline script** (`tools/introspect.py` or `tools/introspect_postgres.sql`):
  credentials never leave the user's machine; they upload the resulting JSON.
- **Connect Database** (Schema page): paste a connection string; the server reads
  table structure once and discards the connection. Nothing is stored or logged.
- **Live plans** (Optimize page): the same connection string enables real
  `EXPLAIN (FORMAT JSON)` plans — actual PostgreSQL planner costs instead of
  estimates. Plain `EXPLAIN` only: the query is *planned*, never *executed*, so
  no data is ever read even here.

## 4. Architecture (how the pieces fit)

```
Browser (Next.js 14, React 18, TypeScript, Tailwind)
   │  src/lib/api.ts — the ONLY place HTTP happens; camelCase JSON
   ▼
FastAPI backend (Python 3.11, fully async)
   ├─ api/            thin HTTP routers; deps.py = dependency-injection wiring
   ├─ services/       business logic (one service per feature)
   │    ├─ optimization.py   the optimize use case
   │    ├─ analytics.py      the NL→SQL use case
   │    ├─ introspection.py  live schema import (connect→read→discard)
   │    ├─ live_plan.py      real EXPLAIN plans
   │    ├─ llm.py            Groq adapter (behind the LLMProvider port)
   │    └─ plan_builder.py   pure estimate synthesis (no I/O)
   ├─ repositories/   ALL database queries live here (SQLAlchemy 2.0 async)
   ├─ schemas/        Pydantic models = the API contract (snake_case in Python,
   │                  camelCase on the wire, converted automatically)
   └─ core/           config, DB engine, error types, logging, sql_safety
   ▼
PostgreSQL (application state: schemas, results, history, settings)
Groq API (Llama 3.3 70B — the "brain")
```

**Why this layering matters (the interview answer):** routers know nothing about
business rules; services know nothing about HTTP; repositories are the only code that
writes SQL against our own DB; the LLM sits behind a `Protocol` interface so swapping
Groq for Anthropic or a test fake is a one-line change in `deps.py`. Each layer can be
tested alone.

## 5. The safety story (your strongest talking point)

SQL is validated at **three points**: user input (client), user input (server), and
LLM output (server). The validator (`app/core/sql_safety.py`) strips comments, rejects
multi-statement SQL, blocks a list of dangerous patterns (`DROP`, `DELETE`, `UPDATE`,
`INSERT`, `ALTER`, `GRANT`, `EXECUTE`, stored procedures…), and requires queries to
begin with `SELECT`, `EXPLAIN`, or `WITH`. 25 tests attack it with bypass attempts.

Privacy layers on top:
- The LLM receives **structure only** — table/column names, types, keys, indexes,
  row estimates. Never a single data row.
- Live connection strings are **never persisted** — used for one introspection or one
  EXPLAIN, then the engine is disposed. Errors never echo the credential back.
- Live plans use plain `EXPLAIN` (not `EXPLAIN ANALYZE`), so even with database
  access the user's query is never actually run.

## 6. Engineering decisions worth explaining

| Decision | Why |
|---|---|
| `asyncio.to_thread` around Groq calls | The Groq SDK is synchronous; called directly it froze the event loop for 30–90 s, blocking every concurrent request. This was the biggest scalability bug found and fixed. |
| Repository pattern | Services stay testable and readable; persistence details are swappable; a grep proves zero SQL outside `repositories/`. |
| `LLMProvider` Protocol (port/adapter) | Dependency inversion: business logic depends on an interface, not on Groq. |
| Estimates clearly labeled + live upgrade path | Never present fabricated numbers as measurements. The UI says "Estimated plans" until a real database is connected, then says "Live plans". Honesty is a feature. |
| Graceful live-plan fallback | If EXPLAIN fails (bad credentials, network), optimization still succeeds with estimates and a visible message — a degraded result beats an error page. |
| `usePersistentState` hook | Next.js unmounts pages on tab switch, destroying `useState`. This hook mirrors state into a module-scoped store so results survive navigation (found by manual browser testing). |
| Custom UI kit (`src/components/ui`) | Button/Field/Modal/DataTable primitives with accessibility built in — focus trapping, auto-wired ARIA, and TypeScript-enforced labels on icon buttons. |
| camelCase↔snake_case at the Pydantic layer | Python code stays idiomatic, the wire format matches TypeScript, and neither side hand-converts. |

## 7. Testing & verification

- **64 backend tests** (`python -m pytest`): endpoint integration tests over in-memory
  SQLite with the LLM mocked, SQL-safety bypass suite, schema service tests, live
  introspection tests (against a real temporary SQLite database), and live-plan
  fallback tests. No network or external services needed.
- **Frontend**: strict TypeScript (`npx tsc --noEmit`), ESLint + Prettier.
- **Manual browser verification** for UX bugs (the tab-switch state loss was found and
  re-verified this way).

## 8. Running & deploying

**Local, everything:** `GROQ_API_KEY=gsk_… docker compose up --build`
(or put `GROQ_API_KEY=…` in a root `.env` file — compose reads it automatically;
this is required on Windows/PowerShell where the inline prefix doesn't work).
Frontend: http://localhost:4028 · API docs: http://localhost:8005/docs

**Cloud (free tier):** Neon (Postgres) + Render (backend, auto-detects the Dockerfile)
+ Vercel (frontend, set `NEXT_PUBLIC_API_BASE_URL`). Set env vars in each dashboard —
the `.env` file is local-only and gitignored.

## 9. Glossary (so nothing in the app is mysterious)

- **Execution plan** — the database's step-by-step strategy for running a query
  (which tables to scan, which indexes to use, how to join). Lower "cost" = faster.
- **EXPLAIN** — the SQL command that shows the plan *without running the query*.
- **Planner cost** — PostgreSQL's internal unitless estimate of work; comparing
  before/after cost shows whether an optimization helped.
- **Index** — a lookup structure that makes filtering/joining on a column fast, at the
  price of slower writes and disk space. Most optimization wins are missing indexes.
- **Seq Scan** — reading an entire table row by row; usually the thing to eliminate.
- **Dialect** — a database's SQL flavor (PostgreSQL vs MySQL vs BigQuery…).
- **Schema introspection** — reading a database's catalog (its self-description) to
  learn its structure without touching data.
- **NL→SQL** — translating a natural-language question into a SQL query.
- **Confidence score** — the LLM's self-assessed certainty; below ~70% means review
  the output carefully.
- **Risk flag** — a warning that the rewrite might change semantics (e.g. NULL
  handling in a `NOT IN`).

## 10. What's honestly not done yet

- Live plans are PostgreSQL-only (MySQL `EXPLAIN FORMAT=JSON` is a natural next step).
- No authentication or rate limiting — required before promoting a public deployment.
- Regex-based SQL validation is defense-in-depth, not a parser; `sqlglot` AST
  validation is the planned upgrade.
- Tables are created with `create_all` at startup; Alembic migrations are needed
  before the first breaking schema change.
- Analytics sample rows are LLM-generated illustrations, clearly not real query
  results (real read-only execution is a possible v2 feature).
