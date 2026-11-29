# `notification-events` — Team 3's event intake (envelope: notification-event-contract 1.0.0)

Team 3 can build the notification dispatcher, templates, preferences and the
notification centre **today**, without Team 1 or Team 2, using these schemas and
example events.

| File | What |
|---|---|
| `edupules_events/registry.py` | Event registry built from the contracts (envelope = Team 3, `academic.*` = Team 1 `academic-entities.json`, `ai.*` = Team 2 `ai-event-contract.json`) |
| `edupules_events/validator.py` | `validate_event(envelope)` — envelope, version, subject type, **producer ownership**, data schema |
| `edupules_events/sources.py` | `ExampleEventSource` (**dev only**), `OutboxEventSource` (real: `platform.event_outbox`, `FOR UPDATE SKIP LOCKED`, exponential retry, dead-letter), `drain()` |
| `examples/event-academic-grade-published.json` | Example academic event |
| `examples/event-academic-attendance-threshold.json` | Example academic event |
| `examples/event-ai-risk-alert-raised.json` | Example AI risk alert |
| `examples/event-ai-intervention-created.json` | Example AI event |
| `examples/invalid-event.json` | Must be rejected (wrong producer, missing field) |
| `tests/` | All examples valid, subscriptions registered, rejection paths, dev-only source |

Examples are synthetic (ids `00000000-0000-4000-8000-…`, "DEV" labels).

## How to consume

```python
from edupules_events import validate_event
from edupules_events.sources import make_event_source, drain
source = make_event_source(conn)                    # EVENT_SOURCE=example | outbox
for event_id, result in drain(source, handle=dispatch_notification, validate=validate_event):
    ...
```

`dispatch_notification` maps `event_type` → template + recipients exactly as
`OUTPUT/notification-event-contract.json → x-contract.subscribed_event_types`
(see `OUTPUT/platform-module/edupules_platform/notifications.py`). Record
`(consumer, event_id)` in `platform.event_consumption` before side effects so
redelivery is harmless.

Error behaviour: invalid envelope / unknown type / unsupported version / wrong
producer → dead-letter (`status='dead'`), never shown to users. Handler error →
retry with backoff, dead after 8 attempts.

## Switch to real events

Set `EVENT_SOURCE=outbox` (default in production; `example` is rejected there).
Team 1 and Team 2 write to the outbox through `EventPublisher.publish()` in the
same transaction as their change. No dispatcher code changes.
