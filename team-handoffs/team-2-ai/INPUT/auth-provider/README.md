# `edupules_auth` — authentication-contract 1.0.0 package (owner: Team 3)

Lets Team 1 and Team 2 authenticate requests and check permissions **from day one**
without Team 3's implementation. Canonical copy lives in `team-handoffs/shared/python/edupules_auth`;
`team-1-academic/INPUT/auth-provider` and `team-2-ai/INPUT/auth-provider` are synced copies
(`python team-handoffs/tools/sync_contracts.py`). Do not edit the copies.

| File | What |
|---|---|
| `edupules_auth/provider.py` | `IdentityProvider` protocol: `authenticate`, `get_user`, `has_permission` |
| `edupules_auth/principal.py` | `Principal` (authentication-contract.json#/$defs/Principal) |
| `edupules_auth/permissions.py` | Permission evaluation from `contracts/roles-permissions-contract.json` (keys, not role names) |
| `edupules_auth/dev_provider.py` | **Dev/test only** `DevIdentityProvider` (`Bearer dev:<key>`), refuses production |
| `edupules_auth/platform_provider.py` | Real provider: verifies JWT, resolves Principal via Team 3 `/auth/me` |
| `edupules_auth/fastapi.py` | `get_principal`, `require_permission("academic.grades.publish")` |
| `fixtures/identities.json` | One synthetic identity per default role + a disabled user + service principal `svc-ai`. No passwords, `@example.invalid` emails |
| `examples/` | Principal / UserIdentity / 403 payloads |

Permissions of fixture identities are **expanded from the contract's default role
bundles**, so when Team 3 changes the catalogue and the contract is re-synced,
the dev identities follow automatically.

## Use

```python
from edupules_auth.fastapi import get_principal, require_permission
@router.post("/sections/{id}/grades:publish",
             dependencies=[Depends(require_permission("academic.grades.publish"))])
```

```bash
AUTH_PROVIDER=dev uvicorn app:app        # then: curl -H "Authorization: Bearer dev:professor" ...
```

Object scope (is this professor teaching that section? is this advisor assigned to that student?)
is **not** decided here — the owning module evaluates `scope_rule` (Team 1's `AcademicScopeResolver`).

## Switch to Team 3

```
AUTH_PROVIDER=platform
PLATFORM_API_BASE_URL=https://<host>/api/v1
JWT_SECRET=<from secret manager>        # or JWKS_URL=https://<host>/api/v1/auth/.well-known/jwks.json
```
No code changes. `AUTH_PROVIDER=dev` is rejected when `ENVIRONMENT=production`.

```bash
pip install fastapi httpx pyjwt pytest && pytest -q tests
```
