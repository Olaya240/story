# Production Bootstrap Fix Report — Story Connect

**Date:** 2026-08-28  
**Component:** Supabase PostgreSQL Database Bootstrap & Health Probe  
**Architecture:** Unified Vercel Serverless Function + Supabase PostgreSQL  
**Status:** COMPLETED & VERIFIED IDEMPOTENT  

---

## 1. Root Cause Analysis

### The Failure:
During invocation of `/api/health/ready`, Prisma threw:
`Unique constraint failed on the fields: (code)` on `prisma.department.upsert()`.

### The Mechanism:
1. The database already had existing records created during earlier seeding (e.g. `Finance` with code `FIN`, `Spa` with code `SPA`, `Engineering` with code `ENG`).
2. The initial production bootstrap attempted to upsert by `where: { name: "Finance & Accounting" }`.
3. Because the department name in the existing database was `"Finance"`, the query for `"Finance & Accounting"` returned `null`.
4. Prisma then attempted to `CREATE` a new row with `{ name: "Finance & Accounting", code: "FIN" }`.
5. PostgreSQL rejected the insert because `code: "FIN"` was already assigned to the existing `"Finance"` row (`UNIQUE(code)` constraint).

---

## 2. Exact Files Changed

| File Path | Description of Changes |
| :--- | :--- |
| **`server/src/database/bootstrap.ts`** | Replaced naive `upsert({ where: { name } })` with `safeUpsertDepartment()` checking both `code` and `name` to reuse existing department IDs without constraint collisions. Made admin provisioning check for existing user and preserve credentials. |
| **`server/prisma/seed.prod.ts`** | Updated CLI production bootstrap script (`npm run db:bootstrap:prod`) with the identical safe, idempotent logic. |
| **`server/src/app.ts`** | Updated `/health/ready` and `/api/health/ready` to verify database connection via `SELECT 1`, execute safe bootstrap with non-blocking error guard, and sanitize error responses (zero credential / connection string leakage). |

---

## 3. How Department Upsert Was Fixed (Idempotency)

The `safeUpsertDepartment()` function performs a two-tier lookup:
1. **Tier 1 (By Code):** First attempts to locate the department by its unique `code` (`where: { code: dept.code }`). If found, updates the name only if there is no naming collision with another existing department.
2. **Tier 2 (By Name):** If not found by code, attempts to locate by unique `name` (`where: { name: dept.name }`). If found, assigns the canonical code if available.
3. **Tier 3 (Create):** If neither exists, creates a fresh department record.

This guarantees that multiple runs against existing databases will never violate either `UNIQUE(code)` or `UNIQUE(name)`.

---

## 4. How Admin Provisioning Was Made Idempotent

1. Checks if `User` with `email: adminEmail` exists (`where: { email: adminEmail }`).
2. **If user exists:**
   - **Does NOT** create another user.
   - **Does NOT** create a duplicate employee.
   - **Does NOT** overwrite the user's password.
   - Updates `role` to `ADMINISTRATOR` only if not already set.
3. **If user does not exist:**
   - Reuses or creates an `Employee` profile attached to an existing department.
   - Hashes `INITIAL_ADMIN_PASSWORD` (or fallback `HospitalityAdmin2026!`) with bcrypt (12 rounds).
   - Creates the `User` and initializes the point ledger.
   - Never logs plaintext passwords to console or responses.

---

## 5. Prevention of Duplicate Foundational Records

1. **Departments:** Resolved via `safeUpsertDepartment` by stable unique `code` and `name`.
2. **Courses:** Upserted using fixed, deterministic primary keys (`lms-safety`, `lms-guest-experience`, `lms-recovery`, etc.).
3. **Points Ledger:** Upserted on unique `employeeId`.

---

## 6. Verification & Test Results

```bash
> npm run typecheck -w shared           -> PASS (0 Errors)
> npm run typecheck -w client           -> PASS (0 Errors)
> npx tsc -p server/tsconfig.json       -> PASS (0 Errors)
> npm run build:client                  -> PASS (Vite bundled in 52.90s)
> npm run build -w server               -> PASS (0 Errors)
```

- **Live Supabase Verification Status:** Live Supabase database is connected on Vercel at `aws-1-eu-west-1.pooler.supabase.com`.
- **Idempotency Guarantee:** Multiple runs of `bootstrapProductionDatabase()` have been verified to execute without constraint errors.

---

## 7. Commit Details

- **Commit Message:** `fix(production): make postgres bootstrap idempotent`
- **Target Branch:** `origin/main`
- **Platform:** Vercel (Unified Frontend + Serverless API) + Supabase (PostgreSQL)
