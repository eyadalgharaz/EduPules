# Team 3 — Platform, Security & Communication · OUTPUT package (`team-3-platform-output`) v1.0.0

Team 3 owns **identity, access, configuration, communication and platform services**:
users, sessions, JWT, roles & permissions, institution settings, notifications,
announcements, messaging, forum, audit logs, file storage, imports/exports and the
event outbox every module publishes to.

| File | Purpose | Consumers |
|---|---|---|
| `platform-database-schema.sql` | Target DDL, schema `platform` (users, roles, sessions, settings, notifications, messaging, audit, files, jobs, **event_outbox**) | Integration |
| `auth-api-contract.yaml` | OpenAPI 3.1 for `/auth/*`, `/users/*`, `/roles`, `/settings`, `/notifications`, `/announcements`, `/messages`, `/audit-logs`, `/files`, `/imports`, `/exports` | Frontend, Team 1, Team 2 |
| `user-identity-contract.json` | UserIdentity (canonical; copy in `shared/`) | everyone |
| `roles-permissions-contract.json` | Permission catalogue (module-owned keys) + default role bundles | everyone |
| `notification-event-contract.json` | Event envelope, NotificationRequest, subscribed events → templates | Team 1, Team 2 |
| `institution-settings-schema.json` | Per-university settings (branding, locale, security, notification policy) | everyone |
| `security-requirements.md` | Platform-wide security baseline (passwords, tokens, CORS, rate limits, audit, PII) | everyone |
| `platform-module/` | Python package skeleton + tests | Team 3 |

`platform-module/edupules_platform`:

| File | Status |
|---|---|
| `events.py` | **Implemented + tested** — `EventPublisher`, `OutboxEventPublisher` (transactional outbox), `InMemoryEventPublisher` |
| `notifications.py` | **Implemented + tested** — event → recipients/template mapping per contract |
| `rbac.py` | **Implemented + tested** — bundle validation, effective permissions, default-role seed (configuration only, no accounts) |
| `router.py` | Skeleton — planned endpoints return **501 `platform.not_implemented`** |

The authentication contract's Python package (`shared/python/edupules_auth`)
is owned by Team 3: `PlatformIdentityProvider` must keep working against the
real `/auth/me` before any change to `authentication-contract.json` is released.

## Definition of done (Team 3)

See `docs/TEAM_INTEGRATION_GUIDE.md` §10.
