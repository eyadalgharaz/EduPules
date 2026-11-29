# API Standards (v1.0.0)

## 1. Paths & versioning

* All routes under `/api/v1/`. A breaking change ships as `/api/v2/…` alongside v1 for ≥ 1 release.
* Path prefixes are owned: see `integration/integration-map.md` §2 (e.g. `/api/v1/ai/**`, `/api/v1/interventions/**` → Team 2).
* Resources are plural nouns: `/students/{id}/grades`. Actions that are not CRUD use a sub-resource verb: `POST /interventions/{id}/actions`.
* "Me" endpoints resolve the caller: `/me/schedule`, `/me/courses`.

## 2. Requests

* JSON bodies, `Content-Type: application/json`; uploads `multipart/form-data`.
* IDs are UUID strings. Dates `YYYY-MM-DD`; timestamps ISO-8601 UTC with `Z`.
* Pagination: `?page=1&page_size=50` (max 200). Sorting: `?sort=-created_at,name`. Filtering: plain query params.
* Idempotency: `POST` that creates money/grades/enrolments accepts `Idempotency-Key` header.

## 3. Responses

* Success: the resource (or list envelope) — **no** `{success:true}` wrapper in new endpoints.
* List envelope:

```json
{ "items": [ … ], "page": 1, "page_size": 50, "total": 132 }
```

* `201` + `Location` for creates, `204` for deletes, `202` + job resource for async work (exports, model training).
* Absent values are `null`. **Never** substitute placeholders (`0`, `"Normal"`, `"TBD"`) for missing data.

## 4. Errors (all teams, all endpoints)

```json
{
  "error": {
    "code": "academic.enrollment.prerequisite_not_met",
    "message": "Prerequisite CS201 has not been passed.",
    "details": [{ "field": "section_id", "issue": "prerequisite_not_met", "course_code": "CS201" }],
    "request_id": "01JDXQ…"
  }
}
```

| HTTP | When | `code` prefix |
|---|---|---|
| 400 | malformed request | `common.bad_request` |
| 401 | missing/invalid/expired token | `auth.unauthenticated` |
| 403 | authenticated, lacks permission or scope | `auth.forbidden` |
| 404 | resource not found (route exists) | `<module>.<entity>.not_found` |
| 409 | conflict / state violation | `<module>.<entity>.conflict` |
| 422 | validation failed | `common.validation_failed` |
| 429 | rate limited | `common.rate_limited` |
| 501 | contract operation not implemented yet | `common.not_implemented` |
| 503 | dependency unavailable (e.g. Team 1 API down for Team 2) | `common.dependency_unavailable` |

* Never return `200` for a failure. Never return fabricated data on failure.
* The legacy `{"detail": "..."}` FastAPI shape remains accepted by the frontend during transition.

## 5. Security

* Every route requires a valid access token except `POST /auth/login`, `POST /auth/refresh`, `POST /auth/password-reset/*`, `GET /health`.
* Every route declares the permission it needs (`require_permission("…")`). The permission catalogue is `team-3-platform/OUTPUT/roles-permissions-contract.json`.
* Object-level checks: a professor may only read students in sections they teach; a student only themself; enforced server-side (scope rules in the permissions contract).

## 6. OpenAPI

* Each team publishes `OUTPUT/<team>-api-contract.yaml` (OpenAPI 3.1). It is the source of truth; FastAPI's generated spec must match it (CI: `tools/validate_contracts.py` + schemathesis in integration).
* Every operation has `operationId`, `x-owner`, `x-status` (`implemented` | `planned`), `security`, `x-permission`, request/response schemas and error responses.

## 7. Headers

| Header | Direction | Purpose |
|---|---|---|
| `Authorization: Bearer` | in | access token |
| `X-Request-ID` | in/out | correlation (generated if absent) |
| `Idempotency-Key` | in | safe retries |
| `Deprecation`, `Sunset` | out | on legacy routes |
