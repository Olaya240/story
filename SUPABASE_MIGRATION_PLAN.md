# Supabase PostgreSQL Migration Plan

**Project:** Story Connect  
**Scope:** Production Database Schema & Migration Lifecycle  
**Target Engine:** PostgreSQL (Supabase)  

---

## 1. Schema & Engine Verification

- **Prisma Schema Provider:** `postgresql` (verified in `server/prisma/schema.prisma`).
- **Connection Configuration:**
  - `DATABASE_URL`: Points to the Supabase Transaction Pooler (`port 6543`) with `?pgbouncer=true` for regular application queries.
  - `DIRECT_URL`: Points to the Supabase Session Pooler or Direct Connection (`port 5432`) for running Prisma migrations.

---

## 2. Migration History Analysis

- **Baseline Migration:** `20260824000000_initial_postgresql`
- **Location:** `server/prisma/migrations/20260824000000_initial_postgresql/migration.sql`
- **Dialect:** Pure PostgreSQL DDL (`CREATE SCHEMA`, `CREATE TABLE`, `UUID`/`TEXT` PKs, `TIMESTAMP(3)`, `FOREIGN KEY ... ON DELETE CASCADE`, `CREATE UNIQUE INDEX`).
- **Compatibility:** 100% PostgreSQL compliant. No SQLite types (`INTEGER PRIMARY KEY AUTOINCREMENT`, etc.) or non-standard syntax.

---

## 3. Migration Execution Protocol

### Production Rule:
> **NEVER** run `prisma db push` in production.  
> **ALWAYS** run `npx prisma migrate deploy`.

### Why `prisma migrate deploy` is mandatory:
1. It applies only pending, versioned SQL migration files tracked in `_prisma_migrations`.
2. It fails fast if there is schema drift or missing migrations.
3. It does not drop tables or columns unpredictably.

---

## 4. Step-by-Step Migration Sequence

### Step 1: Set Direct Connection String
Set `DIRECT_URL` in your deployment environment variables pointing to port `5432` on Supabase.

### Step 2: Apply Migrations
Execute the migration runner:
```bash
cd server
npx prisma migrate deploy
```

### Step 3: Verify Migration History
Confirm the `_prisma_migrations` table contains:
```sql
SELECT migration_name, finished_at FROM "_prisma_migrations";
```
Expected output: `20260824000000_initial_postgresql` with valid timestamp.

### Step 4: Seed Clean Production Baseline (First Run Only)
Run the dedicated production bootstrap script:
```bash
npm run db:bootstrap:prod
```
This provisions:
- Core operational hotel departments
- 6 foundational LMS training courses
- Super Administrator user (`INITIAL_ADMIN_EMAIL` / `INITIAL_ADMIN_PASSWORD`)
- **Zero** demo data, zero fake survey results, zero fake recognitions.

---

## 5. Rollback & Disaster Recovery Strategy

1. **Supabase Point-in-Time Recovery (PITR):** Available directly in Supabase Dashboard.
2. **Schema Drift Detection:** Run `npx prisma migrate status` to check if database matches migrations.
3. **Emergency Backup:** Run `pg_dump` prior to applying any new structural migration.
