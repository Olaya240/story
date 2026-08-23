# STORY CONNECT — PRODUCTION DEPLOYMENT CHECKLIST

Use this checklist prior to, during, and immediately following every production release.

---

## 1. Pre-Deployment Configuration
- [ ] Production domain configured with TLS 1.3 / HTTPS certificate.
- [ ] `NODE_ENV=production` set in environment.
- [ ] High-entropy `JWT_SECRET` generated (64 hex characters) and stored in secrets manager.
- [ ] High-entropy `REFRESH_TOKEN_SECRET` generated and stored in secrets manager.
- [ ] `CLIENT_ORIGIN` set to the exact production frontend URL (e.g. `https://app.hotels-story.com`).
- [ ] `DATABASE_URL` configured for managed PostgreSQL 16 instance.
- [ ] `.env` and `.env.*` files verified to be excluded from git (`.gitignore`).
- [ ] Zero secrets or API keys exposed in frontend JavaScript bundles.

---

## 2. Database & Migrations
- [ ] Managed PostgreSQL 16 instance is running with connection pooling.
- [ ] Schema migrations applied using `npm run db:migrate:deploy -w server` (NEVER `db push`).
- [ ] Initial super admin provisioned via `npm run db:bootstrap:prod -w server` (first deployment only).
- [ ] Database backup cron active (`scripts/backup-db.sh`).
- [ ] Off-site backup destination verified (S3 bucket or cloud storage archive).

---

## 3. Application Security & Runtime
- [ ] Strict rate limiting active on `/api/auth/login` and `/api/auth/forgot-password` (30 req / 15 min).
- [ ] General API rate limiting configured (1000 req / 15 min).
- [ ] Helmet security headers active on Express gateway.
- [ ] CORS headers restricted strictly to `CLIENT_ORIGIN`.
- [ ] File uploads restricted to whitelisted MIME types and 100MB size limit.
- [ ] Error handler configured to suppress internal stack traces in production responses.

---

## 4. Build & Container Verification
- [ ] Full TypeScript typecheck passes with 0 errors across `@story/shared`, `@story/client`, `@story/server`.
- [ ] Production client build generated (`dist/`).
- [ ] Docker image built successfully using multi-stage `Dockerfile`.
- [ ] Container healthchecks passing (`GET /health` and `GET /health/ready`).

---

## 5. Post-Deployment Verification (Smoke Test)
- [ ] `GET /health` returns `HTTP 200 OK` (liveness probe).
- [ ] `GET /health/ready` returns `HTTP 200 OK` (database connectivity probe).
- [ ] Super Administrator can authenticate through real UI form.
- [ ] HR Manager, Department Manager, and Employee dashboards render truthful database data.
- [ ] Direct URL RBAC guards verified (unauthorized routes redirect to `/app` or `/login`).
- [ ] Cross-user access returns `HTTP 403` or `HTTP 404` (zero IDOR vulnerabilities).
- [ ] Logging pipeline captures access logs without recording plaintext passwords or tokens.

---

## 6. Disaster Recovery & Operations
- [ ] Database restore procedure tested and verified using `scripts/restore-db.sh`.
- [ ] Container rollback tag documented in release notes.
- [ ] On-call engineer designated for post-release monitoring window.
