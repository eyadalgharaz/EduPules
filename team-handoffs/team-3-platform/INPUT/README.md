# Team 3 — Platform, Security & Communication · INPUT package

You can start **today** without Team 1 or Team 2.

## Start here
1. Read `../../shared/`.
2. Your own contracts are already drafted in `../OUTPUT/` (auth API, identity, roles & permissions,
   event envelope, settings, security requirements) — you own and refine them.
3. `notification-events/` — event registry + validator built from Team 1/2 event contracts,
   example academic event and AI risk alert, dev-only example event source, real outbox source.
4. `contracts/` — Team 1 academic entities (+ events), Team 2 AI events and risk output, auth contract.
5. `../../shared/python/edupules_auth` — the Python package other teams use to authenticate;
   you own it and must keep `PlatformIdentityProvider` compatible with your `/auth/me`.

## Responsibilities
Users and accounts, password policy, sessions, JWT access/refresh, JWKS, MFA-ready
login; roles, permission catalogue, role assignments with org scopes; institution
settings and branding; notifications (in-app/email/SMS), preferences, templates;
announcements; messaging and forum; audit logs; file storage; imports/exports jobs;
event outbox + dispatcher; rate limiting, CORS, security headers.

## Existing code you take over

| Legacy | Where | Target |
|---|---|---|
| `users`, `notifications`, `announcements`, `audit_logs`, `personal_access_tokens` (unused Laravel leftover) | `database/001_schema.sql` | `platform.*` (`OUTPUT/platform-database-schema.sql`) |
| `/auth/*` (register now admin-only, inactive users rejected); notifications proxy `/ai/notifications` | `backend/app/api/auth.py`, `backend/app/api/notifications.py`, `backend/app/core/` | `/api/v1/auth/*` per `OUTPUT/auth-api-contract.yaml` |
| `APIKeyMiddleware` (exempt list contains `/` → ineffective) | `backend/main.py` | replace with JWT + rate limiting |
| Generic table CRUD used by AdminDataPanel (`/api/v1/admin-panel`) | `backend/app/api/admin_panel.py` | remove or replace with audited endpoints before production |
| Frontend | `frontend/src/modules/platform/*`, `AuthContext.tsx`, `DashboardLayout.tsx`, `AuthPage.tsx` | yours |

## UI you own
Auth page, layout/navigation/header notifications, Dean admin staff, Dean/Admin/Professor settings,
student inbox and announcements, professor/TA communication, admin data panel.

## Do not
- implement academic rules or risk logic; recipients that need academic relationships are resolved
  through `RecipientResolver` (Team 1 data) or provided in the event (Team 2 advisor ids);
- deliver an event that fails validation (dead-letter it).
