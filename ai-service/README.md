# Story Connect AI Service

## Database schema ownership

The AI service owns the legacy SQLAlchemy schema declared by its models. The Node application schema remains owned by Prisma. The two schema lifecycles are separate.

Normal FastAPI startup validates the required tables and performs no DDL. Provision or upgrade the AI schema explicitly before starting a database-backed AI service.

## Explicit provisioning

Use a database URL that explicitly identifies the intended disposable or deployment database. Do not point this command at production during local verification.

PowerShell:

```powershell
Set-Location ai-service
$env:DATABASE_URL = "postgresql+asyncpg://<user>:<password>@<host>:5432/<database>"
python -m alembic -c alembic.ini upgrade head
Remove-Item Env:DATABASE_URL
```

POSIX shell:

```sh
cd ai-service
DATABASE_URL='postgresql+asyncpg://<user>:<password>@<host>:5432/<database>' python -m alembic -c alembic.ini upgrade head
```

The Alembic environment refuses to run without an explicit `DATABASE_URL`. The initial revision is `66bdd76fbda0` and provisions the nine legacy tables. Re-running `upgrade head` against a database already stamped at the current revision is a no-op. Back up existing data and review migration SQL before applying future revisions to persistent databases.

## Install and start

Install the service's Python requirements into a dedicated virtual environment according to your deployment environment, then, after provisioning the schema:

```sh
uvicorn app.main:app --host 0.0.0.0 --port 8080
```

When database integration is enabled, startup validates required tables and fails clearly if provisioning is incomplete. Startup does not create tables or run Alembic automatically. Without `DATABASE_URL`, health checks can run, but authenticated chat and database context require the configured database.

## Tests

Service tests are under `tests/`. The suite includes authentication and security contracts, tenant isolation, retrieval grounding, and RAG behavior. Tests that rely on PostgreSQL or external services require their own disposable test configuration.
