# Event Standards (v1.0.0)

Modules communicate state changes through **domain events**. Producers never
call a consumer's internals; consumers never poll a producer's tables.

## 1. Envelope (all events)

Schema: `team-3-platform/OUTPUT/notification-event-contract.json#/$defs/EventEnvelope`
(identical copy in every INPUT package that produces or consumes events).

```json
{
  "event_id": "8f0c2d5e-0b7c-4a59-9e7e-3f1a2b4c5d6e",
  "event_type": "ai.risk.alert_raised",
  "event_version": 1,
  "occurred_at": "2026-11-29T05:00:00Z",
  "producer": "team-2-ai",
  "subject": { "type": "student", "id": "00000000-0000-4000-8000-000000000201" },
  "correlation_id": "01JDXQ...",
  "data": { "…": "type-specific, see the producer's event contract" }
}
```

## 2. Naming

`<producer-module>.<aggregate>.<past-tense-verb>` — e.g.
`academic.grade.published`, `academic.attendance.threshold_crossed`,
`ai.risk.assessed`, `ai.risk.alert_raised`, `ai.intervention.created`,
`platform.user.created`.

## 3. Delivery

* **Transactional outbox**: producer writes the event into `platform.event_outbox` (shared infrastructure owned by Team 3) **in the same DB transaction** as the state change, via `EventPublisher.publish(envelope)`.
* A dispatcher (Team 3) delivers to subscribers registered in code (`@subscribe("ai.risk.alert_raised")`). At-least-once delivery → **consumers must be idempotent** using `event_id` (`platform.event_consumption` records processed ids per consumer).
* Ordering is guaranteed only per `subject.id`.
* Failed handlers retry with exponential backoff (max 8 attempts) then go to `status='dead'` for manual replay.

## 4. Versioning

* Additive changes (new optional field) keep `event_version`.
* Breaking changes publish a new `event_version` **in parallel** for one release; consumers declare which versions they accept.

## 5. Content rules

* `data` carries what the consumer needs to act **without** calling back the producer (e.g. alert severity, labels for the notification text).
* No grades, GPA or risk probability go into **notification text** unless the recipient is permitted to see them; Team 3 renders templates using the recipient's permissions.
* No secrets, tokens, or passwords — ever.

## 6. Event catalogue (v1)

| Event | Producer | Main consumers | Contract |
|---|---|---|---|
| `academic.grade.published` | Team 1 | Team 2 (refresh features), Team 3 (notify student) | `team-1-academic/OUTPUT/academic-entities.json#/x-events` |
| `academic.attendance.threshold_crossed` | Team 1 | Team 2, Team 3 | same |
| `academic.enrollment.changed` | Team 1 | Team 2 | same |
| `ai.risk.assessed` | Team 2 | Team 3 (audit only), dashboards | `team-2-ai/OUTPUT/ai-event-contract.json` |
| `ai.risk.alert_raised` | Team 2 | Team 3 (notifications) | same |
| `ai.intervention.created` / `.updated` / `.completed` | Team 2 | Team 3 (notify advisor/student) | same |
| `platform.user.created` / `.deactivated` | Team 3 | Team 1 (profile link) | `team-3-platform/OUTPUT/notification-event-contract.json` |
