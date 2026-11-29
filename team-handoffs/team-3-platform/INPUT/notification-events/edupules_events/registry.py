"""
Builds the registry {event_type: (version, data JSON Schema)} from the contracts:

  envelope         team-3-platform/OUTPUT/notification-event-contract.json#/$defs/EventEnvelope (Team 3)
  academic.*       INPUT/contracts/academic-entities.json  x-events          (Team 1)
  ai.*             INPUT/contracts/ai-event-contract.json  x-contract.events (Team 2)
  platform.*       notification-event-contract.json $defs  (Team 3)

Nothing is hand-copied: when a producer bumps its contract, sync_contracts.py
refreshes INPUT/contracts and the registry follows.
"""
from __future__ import annotations

import json
import pathlib
from functools import lru_cache

HERE = pathlib.Path(__file__).resolve().parent
INPUT = HERE.parents[1]
CONTRACTS = INPUT / "contracts"
OWN = INPUT.parent / "OUTPUT"


class UnknownEventType(KeyError):
    pass


def _load(p: pathlib.Path) -> dict:
    return json.loads(p.read_text(encoding="utf-8"))


class EventRegistry:
    def __init__(self, contracts_dir: pathlib.Path = CONTRACTS, own_output: pathlib.Path = OWN):
        notif = _load(own_output / "notification-event-contract.json")
        self.envelope_schema = {"$schema": "https://json-schema.org/draft/2020-12/schema",
                                **notif["$defs"]["EventEnvelope"]}
        self.subscribed = notif["x-contract"]["subscribed_event_types"]
        self._types: dict[str, dict] = {}
        academic = _load(contracts_dir / "academic-entities.json")
        for et, spec in academic["x-events"].items():
            self._types[et] = {"version": spec["version"], "subject": spec["subject"], "owner": "team-1-academic",
                               "schema": spec["data"]}
        ai = _load(contracts_dir / "ai-event-contract.json")
        for et, spec in ai["x-contract"]["events"].items():
            ref = spec["data"].split("/")[-1]
            self._types[et] = {"version": spec["version"], "subject": spec["subject"], "owner": "team-2-ai",
                               "schema": {"$defs": ai["$defs"], **ai["$defs"][ref]}}
        self._types["platform.user.created"] = {"version": 1, "subject": "user", "owner": "team-3-platform",
                                                "schema": notif["$defs"]["PlatformUserCreatedData"]}

    def types(self) -> list[str]:
        return sorted(self._types)

    def spec(self, event_type: str) -> dict:
        try:
            return self._types[event_type]
        except KeyError as e:
            raise UnknownEventType(event_type) from e


@lru_cache(maxsize=1)
def default_registry() -> EventRegistry:
    return EventRegistry()
