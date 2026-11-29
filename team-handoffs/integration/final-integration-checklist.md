# Final integration checklist

Owner of this checklist and of **migration consolidation**: the **Integration Lead**
(one named engineer, rotating per release; recorded in the release PR).
Nothing below may be ticked from reading code — each item needs the command
output or test report attached to the release PR.

## 1. Contracts
- [ ] `python team-handoffs/tools/validate_contracts.py` passes (schemas, OpenAPI, examples, registry).
- [ ] `python team-handoffs/tools/sync_contracts.py --check` passes (no drifted copies).
- [ ] Every operation used by the frontend is `x-status: implemented` or the page shows its not-available state.
- [ ] Contract versions in `integration/contract-registry.json` equal the files' versions.

## 2. Database & migrations
- [ ] Alembic branches `platform`, `academic`, `ai` merged onto baseline `0001` in that order (platform first: users are referenced by everyone).
- [ ] Integration migration adds cross-schema FKs (`academic.students.user_id → platform.users`, `ai.*.student_id → academic.students`).
- [ ] Data migration from legacy `public.*` tables (integer ids → UUIDs, `legacy_id` populated) rehearsed on a copy of a real database; row counts reconciled.
- [ ] `alembic upgrade head` on an empty DB, then `alembic downgrade -1` / `upgrade head` works.
- [ ] `AUTO_CREATE_TABLES=false` and no seed runs in production (`edupules.allow_dev_seed` absent).
- [ ] One database per university; no institution data mixed.

## 3. Providers switched (no fixture in production)
- [ ] `AUTH_PROVIDER=platform` everywhere; `DevIdentityProvider` absent from production config.
- [ ] `ACADEMIC_PROVIDER=team1-inprocess` (monolith) or `team1-http`.
- [ ] `EVENT_SOURCE=outbox`; publishers are `OutboxEventPublisher`.
- [ ] `grep -R "tests/fixtures" frontend/src backend/app` returns nothing; production bundle contains no `@example.invalid` / demo emails.
- [ ] Startup with `ENVIRONMENT=production` fails fast if any provider is a dev provider or a secret is a default.

## 4. Security
- [ ] All routers except `/health` and `/auth/login|refresh` require a valid token (backend smoke test).
- [ ] Permission + object scope enforced on every Team 1/Team 2 endpoint (contract tests with dev identities of every role).
- [ ] Rotated: legacy PostgreSQL password flagged in `docs/PROJECT_AUDIT.md §3.5`; `GEMINI_API_KEY`, `API_KEY`, `SECRET_KEY` from `backend/.env` re-issued if that file was ever shared.
- [ ] `bundle.txt`, `bundle (3).md` removed from the repository (and history purged if the remote is public).
- [ ] CORS restricted to the institution's SPA origin; HTTPS only; refresh cookie Secure/HttpOnly/SameSite=Strict.
- [ ] Generic table CRUD (`/admin-panel/*`) disabled or replaced by audited, permission-checked endpoints.
- [ ] No card/payment data entered or stored by EduPules (finance decision recorded).

## 5. Behaviour (end-to-end on staging with real modules)
- [ ] Professor publishes a grade → `academic.grade.published` in outbox → student notification delivered → Team 2 recomputes features for that student.
- [ ] Attendance crosses the regulation warning threshold → event → student + instructors notified; Team 2 alert raised → advisor notified.
- [ ] Student what-if simulation returns Team 1 numbers (`gpa_calculation_source`), projected CGPA equals `POST /academic/calculations/gpa-projection` for the same input.
- [ ] Each team's service down → its widgets show error state; other widgets still render; no fabricated values anywhere.
- [ ] Disabled user cannot log in; role change takes effect after `/auth/me` refresh.

## 6. Checks
- [ ] Frontend `npx tsc -b` and `npm run build` pass.
- [ ] Backend tests + module tests (`pytest`) pass; calculation test vectors pass.
- [ ] Load test of risk batch scoring and feature-source batch endpoint within agreed limits.
