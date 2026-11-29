"""
EventPublisher — the ONE way any module emits a domain event.

    publisher.publish(envelope)      # inside the caller's DB transaction

OutboxEventPublisher inserts into platform.event_outbox using the caller's
SQLAlchemy session/connection, so the event commits or rolls back with the
business change (transactional outbox). Events are validated before insert.
"""
from __future__ import annotations

import json
import uuid
from datetime import datetime, timezone
from typing import Optional, Protocol


class EventPublisher(Protocol):
    def publish(self, envelope: dict) -> None: ...


def new_envelope(event_type: str, producer: str, subject_type: str, subject_id: str, data: dict,
                 version: int = 1, correlation_id: Optional[str] = None) -> dict:
    return {"event_id": str(uuid.uuid4()), "event_type": event_type, "event_version": version,
            "occurred_at": datetime.now(timezone.utc).isoformat().replace("+00:00", "Z"),
            "producer": producer, "subject": {"type": subject_type, "id": subject_id},
            "correlation_id": correlation_id, "data": data}


def _validator():
    from edupules_events import validate_event   # team-3-platform/INPUT/notification-events
    return validate_event


class OutboxEventPublisher:
    def __init__(self, conn, validate=None):
        self._c = conn
        self._validate = validate or _validator()

    def publish(self, envelope: dict) -> None:
        from sqlalchemy import text
        self._validate(envelope)
        self._c.execute(text(
            "INSERT INTO platform.event_outbox (event_id, event_type, event_version, producer, subject_type, subject_id, "
            "envelope, occurred_at) VALUES (:id, :t, :v, :p, :st, :sid, CAST(:env AS JSONB), :at)"),
            {"id": envelope["event_id"], "t": envelope["event_type"], "v": envelope["event_version"],
             "p": envelope["producer"], "st": envelope["subject"]["type"], "sid": envelope["subject"]["id"],
             "env": json.dumps(envelope), "at": envelope["occurred_at"]})


class InMemoryEventPublisher:
    """Tests and local development: validates and keeps events in a list."""

    def __init__(self, validate=None):
        self.events: list[dict] = []
        self._validate = validate or _validator()

    def publish(self, envelope: dict) -> None:
        self._validate(envelope)
        self.events.append(envelope)
