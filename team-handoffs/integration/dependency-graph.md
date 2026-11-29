# Dependency graph & handoff table

```mermaid
flowchart LR
  subgraph T3[Team 3 · Platform]
    AUTH[authentication-contract<br/>edupules_auth]
    UID[user-identity-contract]
    RBAC[roles-permissions-contract]
    EVT[notification-event-contract<br/>EventPublisher / outbox]
    SET[institution-settings-schema]
  end
  subgraph T1[Team 1 · Academic]
    AAPI[academic-api-contract]
    ENT[academic-entities + x-events]
    CALC[academic-calculation-contract]
    REG[academic-regulations-template]
    FS[AcademicReadService /<br/>feature-sources]
  end
  subgraph T2[Team 2 · AI]
    FIN[academic-feature-input-schema]
    AIAPI[ai-api-contract]
    RISK[risk-prediction-output-schema]
    AEV[ai-event-contract]
  end
  FE[Frontend SPA]

  AUTH --> T1 & T2 & FE
  RBAC --> T1 & T2 & FE
  UID --> T1 & T2
  EVT --> T1 & T2
  SET --> FE
  FIN -. defines need .-> FS
  FS --> T2
  CALC --> T2
  REG --> T2
  ENT -- academic.* events --> EVT
  AEV -- ai.* events --> EVT
  AAPI --> FE
  AIAPI --> FE
  RISK --> FE
```

No cycles at build time: Team 2 depends on Team 1 **only through** the
AcademicProvider adapter; Team 3 depends on Team 1/2 **only through** event
schemas; Teams 1 and 2 depend on Team 3 **only through** `edupules_auth` and
`EventPublisher`. Every arrow has a dev stand-in so nobody waits.

## Handoffs

Full machine-readable registry (with example payloads, validation, error
behaviour, replacement steps): [`contract-registry.json`](contract-registry.json).

| # | Contract | Ver | Owner → Consumer | Format | Day-one stand-in | Replace with |
|---|---|---|---|---|---|---|
| H1 | authentication-contract | 1.0.0 | T3 → T1, T2, FE | JSON Schema + Python pkg | `DevIdentityProvider` (`AUTH_PROVIDER=dev`) | `AUTH_PROVIDER=platform` |
| H2 | user-identity-contract | 1.0.0 | T3 → T1, T2, FE | JSON Schema | dev identities fixture | `GET /users/{id}`, `/users:batchGet` |
| H3 | roles-permissions-contract | 1.0.0 | T3 → all | JSON catalogue | default bundles in contract | `platform.role_permissions` |
| H4 | notification-event-contract | 1.0.0 | T3 → T1, T2 | JSON Schema + `EventPublisher` | `InMemoryEventPublisher` | `OutboxEventPublisher` |
| H5 | institution-settings-schema | 1.0.0 | T3 → FE, T1, T2 | JSON Schema | schema defaults | `GET /settings` |
| H6 | academic-feature-input | 1.0.0 | T1 → T2 (shape defined by T2) | JSON Schema | `FixtureAcademicProvider` | `ACADEMIC_PROVIDER=team1-http` / `team1-inprocess` |
| H7 | academic-calculation-contract | 1.0.0 | T1 → T2, FE | Python (pure) + JSON vectors | vendored `calculation.py` | `POST /academic/calculations/gpa-projection` |
| H8 | academic-regulations-template | 1.0.0 | T1 → T2 | JSON Schema | example regulation | `GET /academic/regulations/{id}` |
| H9 | academic-entities (+ academic.* events) | 1.0.0 | T1 → FE, T2, T3 | JSON Schema | example events | outbox events from T1 |
| H10 | academic-api-contract | 1.0.0 | T1 → FE | OpenAPI 3.1 | ResourceState "not implemented" (501/404) | implemented endpoints |
| H11 | ai-api-contract | 1.0.0 | T2 → FE | OpenAPI 3.1 | same | implemented endpoints |
| H12 | risk-prediction-output | 1.0.0 | T2 → FE, T3 | JSON Schema | — | `/ai/risk/*` |
| H13 | ai-event-contract | 1.0.0 | T2 → T3 | JSON Schema | example events | outbox events from T2 |
