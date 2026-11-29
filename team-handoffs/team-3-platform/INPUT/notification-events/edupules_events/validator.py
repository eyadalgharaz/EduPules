"""Validates an event envelope + its data payload. Invalid events go to the dead-letter path, never to users."""
from __future__ import annotations

from typing import Optional

import jsonschema

from .registry import EventRegistry, UnknownEventType, default_registry


class EventInvalid(ValueError):
    def __init__(self, message: str, code: str = "platform.event.invalid"):
        super().__init__(message)
        self.code = code


def _check(schema: dict, doc: dict, where: str) -> None:
    cls = jsonschema.validators.validator_for(schema, default=jsonschema.Draft202012Validator)
    errs = sorted(cls(schema, format_checker=cls.FORMAT_CHECKER).iter_errors(doc), key=lambda e: list(e.path))
    if errs:
        e = errs[0]
        raise EventInvalid(f"{where} invalid at {'/'.join(map(str, e.path)) or '<root>'}: {e.message}")


def validate_event(envelope: dict, registry: Optional[EventRegistry] = None) -> dict:
    reg = registry or default_registry()
    _check(reg.envelope_schema, envelope, "envelope")
    try:
        spec = reg.spec(envelope["event_type"])
    except UnknownEventType as e:
        raise EventInvalid(f"unknown event_type {envelope['event_type']}", "platform.event.unknown_type") from e
    if envelope["event_version"] != spec["version"]:
        raise EventInvalid(f"{envelope['event_type']} v{envelope['event_version']} not supported (expected v{spec['version']})",
                           "platform.event.unsupported_version")
    if envelope["subject"]["type"] != spec["subject"]:
        raise EventInvalid(f"subject.type must be {spec['subject']}")
    if envelope["producer"] != spec["owner"]:
        raise EventInvalid(f"{envelope['event_type']} may only be produced by {spec['owner']}", "platform.event.wrong_producer")
    _check(spec["schema"], envelope["data"], "data")
    return envelope
