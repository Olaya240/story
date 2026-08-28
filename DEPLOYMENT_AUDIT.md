# Story Connect — Deployment Audit Report

**Date:** 2026-08-27  
**Project:** Story Connect — Enterprise Employee Experience Platform for Luxury Hotels  
**Repository Path:** `D:\story`  
**DevOps Engineer:** Lead Production DevOps  

---

## Executive Summary

An exhaustive inspection of the Story Connect codebase was conducted across all workspaces (`shared`, `server`, `client`), configuration files, Dockerfiles, and database schemas. The project is structured as an npm workspaces monorepo ready for cloud-native deployment.

---

## Key Audit Findings

### 1. Frontend Build & Start Commands
- **Framework:** React 19 + Vite 6 + Tailwind CSS v4 + TypeScript.
- **Dev Command:** `npm run dev -w client` (`vite --host 0.0.0.0`).
- **Build Command:** `npm run build -w client` (`tsc -b && vite build`).
- **Root Build Command:** `npm run build:client` (Builds shared + client and copies output to root `dist/`).
- **Output Directory:** `client/dist` (and root `dist/` for Vercel).

### 2. Backend Build & Start Commands
- **Framework:** Node.js 20 + Express 4.21 + TypeScript.
- **Dev Command:** `npm run dev -w server` (`tsx watch src/index.ts`).
- **Build Command:** `npm run build -w server` (`npm run build:shared && tsc -p tsconfig.json`).
- **Start Command:** `npm run start -w server` (`node dist/index.js`).

### 3. Prisma & Database Configuration
- **Prisma Schema:** `server/prisma/schema.prisma`
- **Database Provider:** `postgresql`
- **Datasource Configuration:**
  ```prisma
  datasource db {
    provider  = "postgresql"
    url       = env("DATABASE_URL")
    directUrl = env("DIRECT_URL")
  }
  ```
- **PostgreSQL Baseline Migration:** `server/prisma/migrations/20260824000000_initial_postgresql/migration.sql` is present and contains full PostgreSQL DDL (1,120 lines).
- **SQLite Status:** No SQLite dependencies or migrations remain in the codebase. All SQLite artifacts (`dev.db`) are excluded via `.gitignore`.

### 4. Networking, Ports & Host Binding
- **Port Handling:** Backend reads `process.env.PORT || 4000`.
- **Host Binding:** Explicitly binds to `0.0.0.0` in `server/src/index.ts`, satisfying generic container and PaaS requirements.

### 5. CORS & Origin Isolation
- **Configuration:** `server/src/app.ts` parses `env.CLIENT_ORIGIN` (supports comma-delimited strings).
- **Production Mode:** Enforces origin checking against `allowedOrigins`. Requests without origin (e.g. server-to-server health checks) are explicitly permitted.
- **Security Recommendation:** Production environment variable must set `CLIENT_ORIGIN` to the exact Vercel frontend URL (never wildcard `*`).

### 6. Health & Readiness Probes
- **Liveness Probe:** `GET /health` returns `{ "status": "ok", "service": "story-connect-api" }`.
- **Readiness Probe:** `GET /health/ready` executes a Prisma query against PostgreSQL and returns `200` (`connected`) or `503` (`disconnected`).

### 7. API Base URL & Frontend Routing
- **API URL Discovery:** `client/src/services/api.ts` reads `import.meta.env.VITE_API_URL`.
- **SPA Routing:** `vercel.json` rewrites non-asset routes to `/index.html` preventing 404s on browser refresh for routes like `/login`, `/app`, `/app/profile`, `/app/recognition`.

### 8. Security & Secret Leakage Check
- **No Hardcoded Secrets:** No live production passwords, API keys, or JWT secrets are hardcoded in git-tracked source code.
- **Error Sanitization:** `server/src/middlewares/error.ts` catches errors and returns sanitized JSON error payloads without stack traces in production.
- **Security Headers:** `helmet()` and rate-limiting (`rateLimiter(1000, 15*60*1000)`) are active.

---

## Audit Checklist Summary

| Check Item | Status | Notes |
| :--- | :---: | :--- |
| Frontend build command | ✅ | `npm run build:client` outputs to `dist` |
| Backend start command | ✅ | `npm run start -w server` runs compiled JS |
| Database provider | ✅ | PostgreSQL |
| PostgreSQL migrations | ✅ | Baseline migration `20260824000000` exists |
| SQLite artifacts | ✅ | None in code / excluded via `.gitignore` |
| `PORT` dynamic handling | ✅ | Reads `process.env.PORT` |
| `0.0.0.0` host binding | ✅ | Configured in `server/src/index.ts` |
| `/health` & `/health/ready` | ✅ | Both endpoints functional with DB probe |
| CORS origin isolation | ✅ | Configured via `CLIENT_ORIGIN` |
| SPA routing rewrite | ✅ | Handled via `vercel.json` |
| Hardcoded secrets in git | ✅ | None found |
