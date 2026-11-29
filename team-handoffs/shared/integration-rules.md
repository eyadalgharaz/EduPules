# Integration Rules (v1.0.0)

1. **Ownership is exclusive.** Every table, endpoint prefix, event type and page has one owner (`integration/integration-map.md`). Changes to an owned artifact require the owner's approval (CODEOWNERS).
2. **Contracts before code.** A cross-team dependency starts with a contract file in the provider's `OUTPUT/` (or `shared/`). Consumers code against the contract + the INPUT adapter, never against the provider's internals.
3. **No duplicated business logic.** In particular:
   * GPA/CGPA, credit counting, academic standing, progression → Team 1 (`academic-calculation-contract.json`).
   * Risk scoring, predictions, recommendations, simulations → Team 2.
   * Authentication, authorization decisions, notification delivery, audit → Team 3.
4. **Adapters are the only switch.** INPUT providers (`DevIdentityProvider`, `FixtureAcademicProvider`, example events) are replaced by the real ones via configuration; business code depends on the interface.
5. **Fixtures are dev/test-only.** Fixture providers raise at import/initialisation time when `ENVIRONMENT=production`. Fixture data is visibly synthetic (`DEV …`, `example.invalid`, UUID range `00000000-0000-4000-8000-…`).
6. **No silent fallbacks.** If a dependency fails, return `503 common.dependency_unavailable` (or surface the error) — never cached-forever, invented, or default data.
7. **Versioned contracts.** Semantic versioning; breaking change ⇒ major bump + migration window (`integration/contract-versioning.md`). Contract copies are synced by `tools/sync_contracts.py`; CI fails on drift.
8. **Security by default.** Every endpoint authenticated & permission-checked; object scopes enforced server-side; audit events for privileged actions; no secrets in repos or packages.
9. **Definition of done** for any handoff: contract file + example payloads that validate + implementation + tests (unit, API, contract) + OpenAPI matches + README "how to consume" + known issues listed.
10. **Claims require evidence.** Integration status in `integration/final-integration-checklist.md` may only be ticked with a link to a passing test run.
