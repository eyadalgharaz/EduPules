# Shared Architecture — EduPules v1 (contract version 1.0.0)

## 1. Style: modular monolith

One deployable backend, one deployable SPA, **one PostgreSQL database per
university deployment**. Inside the backend, code is split into three domain
modules with hard boundaries. This is deliberately *not* three services: one
transaction boundary, one auth system, one migration history, one deploy.

```text
                       ┌───────────────────────── React + TypeScript SPA ─────────────────────────┐
                       │ src/modules/academic   src/modules/ai   src/modules/platform   (services) │
                       └──────────────────────────────────┬───────────────────────────────────────┘
                                                          │ HTTPS /api/v1  (JWT bearer)
┌─────────────────────────────────────────── FastAPI application ───────────────────────────────────────────┐
│  platform middleware: auth (JWT verify) · RBAC permission check · request-id · audit · error envelope      │
│                                                                                                            │
│  ┌──────────────────────┐   in-process interface    ┌──────────────────────┐   events (outbox)   ┌───────┐ │
│  │ Team 1  academic     │ ────────────────────────▶ │ Team 2  ai           │ ──────────────────▶ │ Team 3│ │
│  │  /api/v1/students …  │  AcademicReadService      │  /api/v1/ai/…        │  risk/alert events  │ plat- │ │
│  │  source of truth     │  AcademicCalculation      │  predictions, alerts │                     │ form  │ │
│  └──────────┬───────────┘                           └──────────┬───────────┘                     │ /auth │ │
│             │  identity / permissions (IdentityProvider)       │                                 │ /users│ │
│             └────────────────────────────────────────────────────────────────────────────────▶ │ /noti…│ │
└─────────────────────────────────────────────────────┬──────────────────────────────────────────────┴───────┘
                                                      │ SQLAlchemy 2 · Alembic (single history)
                                      ┌───────────────▼────────────────┐
                                      │ PostgreSQL (one per university)│
                                      │  academic.* · ai.* · platform.*│  ← one schema per owning team
                                      └────────────────────────────────┘
```

## 2. Technology baseline

| Layer | Choice |
|---|---|
| Frontend | React 19 + TypeScript (strict), Vite, Tailwind, Recharts |
| Backend | Python 3.11+, FastAPI, Pydantic v2 |
| ORM / migrations | SQLAlchemy 2.0 (typed `Mapped[]` models) / Alembic |
| Database | PostgreSQL 15+, one database per university, one **PostgreSQL schema per team** (`academic`, `ai`, `platform`) |
| Auth | JWT access token (≤ 15–30 min) + rotating refresh token (Team 3) |
| API | REST, JSON, versioned under `/api/v1/`, OpenAPI 3.1 per team |
| AI | Python ML (scikit-learn / similar) inside Team 2's module; models versioned in `ai.model_versions` |

## 3. Module boundaries

| Module | Python package (target) | Owns | May call |
|---|---|---|---|
| academic | `backend/app/modules/academic` | academic structure, students' academic records, courses, sections, enrollments, grades, GPA/CGPA, attendance, transcripts, regulations | `platform` IdentityProvider (read-only), event publisher |
| ai | `backend/app/modules/ai` | features, predictions, risk, explanations, alerts, recommendations, simulations, interventions | `academic` AcademicReadService + AcademicCalculation (read-only), `platform` IdentityProvider, event publisher |
| platform | `backend/app/modules/platform` | users, roles, permissions, sessions, settings, branding, notifications, announcements, messaging, audit, import/export | nothing domain-specific; consumes events |

**Allowed cross-module access** (in-process): only through the Python
interfaces published in each team's OUTPUT (`AcademicReadService`,
`AcademicCalculationService`, `IdentityProvider`, `EventPublisher`).
**Never** import another module's models or query its tables directly, except
the read-only views each owner publishes (see `database-standards.md` §6).

## 4. Request lifecycle

1. SPA sends `Authorization: Bearer <access_token>`.
2. Platform middleware verifies the JWT (signature, `exp`, `iss`, `aud`) → builds `Principal` (see `authentication-contract.json`).
3. Route dependency `require_permission("academic.grades.read", scope=…)` checks RBAC.
4. Module service executes; cross-module reads go through published interfaces.
5. State changes that other modules care about emit an **event** into the transactional outbox (`event-standards.md`).
6. Errors are returned in the standard error envelope (`api-standards.md` §4); `X-Request-ID` echoed.

## 5. Parallel development model

Each team runs the whole app locally with its **own local database** and the
INPUT adapters standing in for the other teams:

| Team | Stand-in for others | Switch to real |
|---|---|---|
| 1 | `AUTH_PROVIDER=dev` (dev identities) | `AUTH_PROVIDER=platform` |
| 2 | `ACADEMIC_PROVIDER=fixture`, `AUTH_PROVIDER=dev` | `ACADEMIC_PROVIDER=team1`, `AUTH_PROVIDER=platform` |
| 3 | `EVENT_SOURCE=examples` | `EVENT_SOURCE=outbox` |

Local databases must apply the **shared baseline migration** first so table
names, schemas and FK targets match the final shared database.

## 6. Existing code → target modules

The current code base (see `docs/PROJECT_AUDIT.md`) keeps running during the
transition. Legacy routes (`/api/v1/analytics/*`, `/api/v1/ai/quizzes`, …) are
re-implemented by their owner team behind the contract paths, then the legacy
route is removed in a minor release after the frontend has switched (the
frontend service layer already isolates every path).
