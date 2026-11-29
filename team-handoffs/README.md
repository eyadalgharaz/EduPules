# EduPules — Team Handoff System

Three teams build EduPules **in parallel from day one**. Each team gets an
`INPUT/` package it can start with immediately and produces an `OUTPUT/`
package that becomes the real input of the teams that consume it.

```text
team-handoffs/
├── shared/                 contracts & standards every team follows (owned by Integration)
├── team-1-academic/        Team 1 — Academic Management System
│   ├── INPUT/              what Team 1 receives on day one
│   └── OUTPUT/             what Team 1 delivers  (= "team-1-academic-output" package)
├── team-2-ai/              Team 2 — AI & Academic Intelligence
│   ├── INPUT/
│   └── OUTPUT/             (= "team-2-ai-output")
├── team-3-platform/        Team 3 — Platform, Security & Communication
│   ├── INPUT/
│   └── OUTPUT/             (= "team-3-platform-output")
├── integration/            integration map, dependency graph, versioning, final checklist
└── tools/                  contract sync / validation scripts + CI checks
```

## Hand a team its package

| Team | Give them | They start with |
|---|---|---|
| Team 1 · Academic | `shared/` + `team-1-academic/` | `INPUT/README.md` → `INPUT/auth-provider/` (dev identities, no Team 3 needed) |
| Team 2 · AI | `shared/` + `team-2-ai/` | `INPUT/README.md` → `INPUT/academic-provider/` (fixture academic data, no Team 1 needed) |
| Team 3 · Platform | `shared/` + `team-3-platform/` | `INPUT/README.md` → `INPUT/notification-events/` (example events, no Team 1/2 needed) |

## Single source of truth for contracts

Every contract file has exactly **one owner** and lives in that owner's
`OUTPUT/` (or in `shared/` for cross-cutting contracts). Consumer `INPUT/`
packages contain **copies** under `INPUT/contracts/` so each package is
self-contained. Copies are generated, never hand-edited:

```bash
python team-handoffs/tools/sync_contracts.py          # refresh all INPUT/contracts copies
python team-handoffs/tools/sync_contracts.py --check  # CI: fail if any copy drifted
python team-handoffs/tools/validate_contracts.py      # JSON Schema / OpenAPI / example validation
```

The registry of every handoff (name, version, owner, consumer, formats,
validation, error behaviour, replacement steps) is
[`integration/contract-registry.json`](integration/contract-registry.json).

## Rules that matter most

1. Development fixtures are **development-only**. Every fixture provider refuses
   to start when `ENVIRONMENT=production`.
2. Replace a template provider with the real one by changing **one environment
   variable** (`ACADEMIC_PROVIDER`, `AUTH_PROVIDER`, `EVENT_SOURCE`) — never by
   rewriting business logic.
3. No team implements another team's business logic (e.g. Team 2 never computes
   GPA; it calls Team 1's academic calculation contract).
4. Breaking contract changes require a major version bump and the process in
   [`integration/contract-versioning.md`](integration/contract-versioning.md).
5. No secrets, production credentials or real student data in any package.
