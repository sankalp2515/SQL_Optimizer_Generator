from __future__ import annotations

import asyncio
import os

import pytest

# Point at a test env before any app imports
os.environ.setdefault("DATABASE_URL", "sqlite+aiosqlite:///:memory:")
os.environ.setdefault("groq_api_key", "test-key")
os.environ.setdefault("ENVIRONMENT", "development")
os.environ.setdefault("ENABLE_TELEMETRY", "false")


@pytest.fixture(scope="session")
def event_loop():
    """Use a session-scoped event loop for all async tests."""
    policy = asyncio.get_event_loop_policy()
    loop = policy.new_event_loop()
    yield loop
    loop.close()
