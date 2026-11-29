# database/

| Path | Purpose | Production? |
|---|---|---|
| `001_schema.sql` | Current (legacy, integer-PK) schema — baseline for Alembic revision `0001_baseline` | ✅ via Alembic |
| `003_views.sql` | Reporting views + materialized views | ✅ via Alembic |
| `dev-seeds/` | Fake departments/students/grades and demo login accounts | ❌ **Never** |
| `legacy/schema.sql` | Older diverging copy of the schema. Kept for reference only — do not apply | ❌ |

## Production initialisation

```bash
cd backend
alembic upgrade head          # applies 001_schema.sql + 003_views.sql as the baseline
```

Production startup (`ENVIRONMENT=production`) never creates tables and never seeds data.
Institution data arrives through Team 1 import jobs / APIs, users through Team 3.

## Local development data (opt-in)

```bash
createdb edupules_dev
cd backend && DATABASE_URL=postgresql://…/edupules_dev alembic upgrade head
cd ../database
export PGOPTIONS='-c edupules.allow_dev_seed=on'
psql -d edupules_dev -f dev-seeds/002_seed.sql        # TRUNCATEs core tables!
psql -d edupules_dev -f dev-seeds/005_demo_login_accounts.sql
psql -d edupules_dev -f dev-seeds/006_demo_professor_workload.sql
```

Every dev seed aborts unless `edupules.allow_dev_seed=on` is set for the session.
Demo passwords in these files are public — never create these accounts on a shared server.
