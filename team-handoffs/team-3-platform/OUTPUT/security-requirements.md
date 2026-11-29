# Security Requirements — Platform (Team 3) · v1.0.0

These requirements are **acceptance criteria** for Team 3 and **constraints**
for Teams 1–2. Items marked ⚠ are known gaps in the current code base
(see `docs/PROJECT_AUDIT.md`).

## 1. Authentication

| # | Requirement |
|---|---|
| A1 | Passwords hashed with argon2id (or bcrypt cost ≥ 12). Min length from settings (default 12). Breached-password check (k-anonymity API or offline list) on set/reset. |
| A2 | Access token TTL ≤ 30 min; refresh tokens rotating, stored hashed, httpOnly + Secure + SameSite=Strict cookie for browsers; reuse detection revokes the session family. |
| A3 | Logout revokes the session server-side. ⚠ currently a no-op. |
| A4 | Login rate limiting: per IP and per account; lockout after `max_failed_logins` for `lockout_minutes`; generic error messages (no account enumeration). |
| A5 | MFA (TOTP) mandatory for `super_admin` / `institution_admin`, optional for others. |
| A6 | Password reset: single-use, hashed token, 30 min expiry, always `202`, revokes all sessions on success. |
| A7 | Self-registration disabled. Accounts are created by admins or imports (invitation flow). ⚠ `/auth/register` was public and allowed `role=admin` — fixed in this pass (admin-only), to be replaced by `POST /users`. |
| A8 | Production refuses to start with the default `SECRET_KEY`, `DEBUG=true` or `AUTO_CREATE_TABLES=true` (implemented in `app/core/config.py::validate_for_production`). Use RS256 + key rotation (JWKS) in production. |

## 2. Authorization

| # | Requirement |
|---|---|
| Z1 | Every route has an explicit permission dependency; default-deny. Router-level `Depends(get_current_user)` added in this pass as a floor. |
| Z2 | Permission checks use permission keys, not role names. ⚠ legacy code compares role strings. |
| Z3 | Object-level scope enforced by the owning module (`scope_rule` in roles-permissions-contract.json). E.g. `GET /analytics/students` must not return all students to a TA. |
| Z4 | `/admin-panel` generic table CRUD restricted to `platform.admin_panel.use` (super admin), fully audited, disabled in production by default (feature flag). ⚠ currently allows editing `users` incl. password hashes. |
| Z5 | Users may never escalate their own roles; role grants require `platform.roles.manage` and are audited. |

## 3. Data protection

| # | Requirement |
|---|---|
| D1 | TLS everywhere; HSTS; secure cookies. |
| D2 | PII minimisation: AI tables store only `student_id`. Notification texts respect the recipient's permissions. |
| D3 | Secrets only via environment / secret manager. Never in git, images, handoff packages or frontend `VITE_*`. ⚠ a real local DB password was committed (`backend/.env.example`, `config.py`, `bundle*.md/txt`) — **rotate it**. |
| D4 | External LLM calls (career roadmap → Gemini) only behind feature flag `career_roadmap_llm`, with a data-processing agreement, minimal payload, no names/IDs. |
| D5 | Payment card data never processed or stored by EduPules (PCI-DSS) — delegate to provider hosted checkout. ⚠ the legacy payment modal collected card number/CVV (removed in this pass). |
| D6 | Backups encrypted; restore tested; retention policy per institution. |

## 4. Audit & monitoring

| # | Requirement |
|---|---|
| M1 | `platform.audit_logs` append-only (no UPDATE/DELETE for app role). Audit: logins, role changes, settings changes, grade publish/changes, transcript issue, data exports, admin-panel use, intervention changes. |
| M2 | Every request has `X-Request-ID`; logs are structured JSON without tokens/passwords/PII. |
| M3 | Security alerts: repeated failed logins, refresh token reuse, privilege changes. |

## 5. Web security

| # | Requirement |
|---|---|
| W1 | CORS allow-list from config only in production (implemented in `main.py`). |
| W2 | CSP (no inline scripts), `X-Content-Type-Options`, `Referrer-Policy`, frame-ancestors none. |
| W3 | Upload limits & type sniffing for imports/materials; antivirus scan hook. |
| W4 | Dependency scanning (pip-audit, npm audit) in CI; container image scanning. |

## 6. Verification (Definition of Done for Team 3)

* Automated tests for A1–A7, Z1–Z5 (positive & negative).
* OWASP ASVS L2 checklist reviewed and attached to the release.
* Pen-test style smoke: unauthenticated access to every non-public route returns 401 (script in `integration/final-integration-checklist.md`).
