# Team 1 — Academic Management System · OUTPUT package (`team-1-academic-output`) v1.0.0

Team 1 is the **source of truth for academic facts and academic calculations**.

| File | Purpose | Consumers |
|---|---|---|
| `academic-database-schema.sql` | Target DDL, schema `academic` | Integration (migration consolidation) |
| `academic-models/` | SQLAlchemy 2.0 models (Alembic branch `academic`) | Team 1 |
| `academic-api-contract.yaml` | OpenAPI 3.1, `/api/v1`; `x-status` implemented/planned, `x-legacy-path` | Frontend, Team 2 |
| `academic-entities.json` | JSON Schemas of academic resources + `x-events` | Frontend, Team 2, Team 3 |
| `academic-regulations-template.json` | Regulation (bylaw) document schema + example | Team 1, Team 2 (read-only) |
| `academic-calculation-contract.json` | Calculation functions, inputs/outputs, **test vectors** | Team 2 (what-if), frontend |
| `academic-data-dictionary.md` | Tables, legacy mapping, derived values, privacy classes | everyone |
| `academic-integration-guide.md` | What Team 1 provides/consumes, events, errors, switching | everyone |
| `academic-module/` | Python package skeleton + tests | Team 1 |

## Ownership

* Tables: everything in schema `academic`.
* API prefixes: `/students`, `/courses`, `/sections`, `/enrollments`, `/attendance`,
  `/assessments`, `/materials`, `/document-requests`, `/departments`, `/faculties`,
  `/programs`, `/academic-years`, `/semesters`, `/academic/*`, `/me/*` (academic parts).
* UI: `frontend/src/modules/academic/*` and the pages listed in
  `../../integration/integration-map.md`.
* Permissions: `academic.*` keys in `team-3-platform/OUTPUT/roles-permissions-contract.json`.

## Delivery order (so the other teams unblock fastest)

1. Structure + calendar + regulations (needed by everything).
2. Students, courses, sections, enrollments.
3. Grade components, gradebook, publication → `academic.grade.published`.
4. Attendance sessions → `academic.attendance.threshold_crossed`.
5. **Feature-source endpoints** (Team 2 switches from fixtures here).
6. GPA projection endpoint, transcripts, document requests, reports.

## Definition of done (Team 1)

See `docs/TEAM_INTEGRATION_GUIDE.md` §10. In short: endpoint implemented per
contract, permission + scope enforced, contract tests + calculation vectors
green, events written via outbox, frontend service path switched, no fixture
imported by production code.
