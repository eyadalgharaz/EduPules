"""
Event sources for Team 3's notification dispatcher.

  EVENT_SOURCE = example  → ExampleEventSource: replays ../examples/*.json (DEVELOPMENT ONLY,
                             refuses ENVIRONMENT=production)
               | outbox   → OutboxEventSource: claims pending rows from platform.event_outbox
                             (FOR UPDATE SKIP LOCKED) — the real source

Consumers must be idempotent: record (consumer, event_id) in platform.event_consumption.
"""
from __future__ import annotations

import json
import os
import pathlib
from typing import Iterator, Optional, Protocol

EXAMPLES = pathlib.Path(__file__).resolve().parents[1] / "examples"


class EventSource(Protocol):
    def claim(self, limit: int = 100) -> list[dict]: ...
    def ack(self, event_id: str) -> None: ...
    def fail(self, event_id: str, error: str, dead: bool = False) -> None: ...


class ExampleSourceForbidden(RuntimeError):
    pass


class ExampleEventSource:
    def __init__(self, directory: pathlib.Path = EXAMPLES, environment: Optional[str] = None):
        env = (environment or os.getenv("ENVIRONMENT", "development")).lower()
        if env in ("production", "prod"):
            raise ExampleSourceForbidden("ExampleEventSource is development-only")
        self._pending = [json.loads(p.read_text(encoding="utf-8")) for p in sorted(directory.glob("event-*.json"))]
        self.acked: list[str] = []
        self.failed: list[tuple[str, str, bool]] = []

    def claim(self, limit: int = 100) -> list[dict]:
        out, self._pending = self._pending[:limit], self._pending[limit:]
        return out

    def ack(self, event_id: str) -> None:
        self.acked.append(event_id)

    def fail(self, event_id: str, error: str, dead: bool = False) -> None:
        self.failed.append((event_id, error, dead))


class OutboxEventSource:
    """SQLAlchemy Connection/Session over platform.event_outbox (schema: platform-database-schema.sql)."""
    MAX_ATTEMPTS = 8

    def __init__(self, conn):
        self._c = conn

    def claim(self, limit: int = 100) -> list[dict]:
        from sqlalchemy import text
        rows = self._c.execute(text(
            "SELECT envelope FROM platform.event_outbox WHERE status='pending' AND next_attempt_at <= now() "
            "ORDER BY occurred_at LIMIT :n FOR UPDATE SKIP LOCKED"), {"n": limit}).scalars().all()
        return [r if isinstance(r, dict) else json.loads(r) for r in rows]

    def ack(self, event_id: str) -> None:
        from sqlalchemy import text
        self._c.execute(text("UPDATE platform.event_outbox SET status='dispatched' WHERE event_id=:id"), {"id": event_id})

    def fail(self, event_id: str, error: str, dead: bool = False) -> None:
        from sqlalchemy import text
        self._c.execute(text(
            "UPDATE platform.event_outbox SET attempts = attempts + 1, last_error = :e, "
            "status = CASE WHEN :dead OR attempts + 1 >= :max THEN 'dead' ELSE 'pending' END, "
            "next_attempt_at = now() + make_interval(secs => power(2, attempts + 1) * 15) WHERE event_id = :id"),
            {"id": event_id, "e": error[:2000], "dead": dead, "max": self.MAX_ATTEMPTS})


def make_event_source(conn=None) -> EventSource:
    kind = os.getenv("EVENT_SOURCE") or ("outbox" if os.getenv("ENVIRONMENT", "").lower() == "production" else "example")
    if kind == "example":
        return ExampleEventSource()
    if kind == "outbox":
        if conn is None:
            raise ValueError("EVENT_SOURCE=outbox needs a database connection")
        return OutboxEventSource(conn)
    raise ValueError(f"Unknown EVENT_SOURCE={kind!r}")


def drain(source: EventSource, handle, validate) -> Iterator[tuple[str, str]]:
    """Claim → validate → handle → ack; invalid events are dead-lettered, handler errors retried."""
    for env in source.claim():
        eid = env.get("event_id", "?")
        try:
            validate(env)
        except Exception as e:   # noqa: BLE001
            source.fail(eid, str(e), dead=True)
            yield eid, "dead"
            continue
        try:
            handle(env)
        except Exception as e:   # noqa: BLE001
            source.fail(eid, str(e))
            yield eid, "retry"
            continue
        source.ack(eid)
        yield eid, "ok"
