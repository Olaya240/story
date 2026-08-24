# STORY CONNECT — FREE DEPLOYMENT CHECKLIST
## Pre-Flight & Live Verification Checklist for Vercel + Render + Supabase

---

### Phase 1: Repository & Codebase Hardening
- [x] **PostgreSQL Datasource Active:** `server/prisma/schema.prisma` uses `provider = "postgresql"`.
- [x] **Clean PostgreSQL Migrations:** `server/prisma/migrations/20260824000000_initial_postgresql/migration.sql` uses `TIMESTAMP(3)` and clean SQL.
- [x] **Prisma Client Validated:** `npx prisma validate` passes with zero schema errors.
- [x] **No Secrets in Source:** Zero passwords, API keys, or private connection strings in repository.
- [x] **Git Exclusions Configured:** `.gitignore` excludes `.env`, `*.db`, and sensitive files.
- [x] **Docker Exclusions Configured:** `.dockerignore` excludes `node_modules`, `.env`, and local caches.
- [x] **Dynamic PORT Support:** Express server binds to `0.0.0.0` and listens on `process.env.PORT || 4000`.
- [x] **VITE_API_URL Configured:** Frontend `client/src/services/api.ts` routes requests to `VITE_API_URL`.
- [x] **Vercel SPA Rewrites:** `vercel.json` includes SPA routing fallback to `index.html`.
- [x] **Render Blueprint Ready:** `render.yaml` specifies Docker Web Service with health checks.
- [x] **Idempotent Production Bootstrap:** `server/prisma/seed.prod.ts` verified with zero fake data.
- [x] **0 TypeScript Errors:** All packages (`shared`, `client`, `server`) compile cleanly.
- [x] **Production Client Build Passes:** `npm run build:client` builds Vite bundle in ~35s.

---

### Phase 2: Supabase Setup Checklist (Operator Actions)
- [ ] Supabase project created (`story-connect-db`).
- [ ] Database password saved in secure password manager.
- [ ] `DATABASE_URL` copied from Supabase Dashboard (Connection Pooling URI, port 6543 or 5432).

---

### Phase 3: Render Setup Checklist (Operator Actions)
- [ ] Render account connected to GitHub repository `Olaya240/story`.
- [ ] Web Service created with Docker runtime.
- [ ] Health check path set to `/health`.
- [ ] `NODE_ENV=production` set in Environment Variables.
- [ ] `DATABASE_URL` set to Supabase connection string.
- [ ] `JWT_SECRET` generated (64-byte random hex) and set.
- [ ] `REFRESH_TOKEN_SECRET` generated and set.
- [ ] `INITIAL_ADMIN_EMAIL` and `INITIAL_ADMIN_PASSWORD` set.
- [ ] Initial deployment completed and status reports **Live**.
- [ ] `npm run db:bootstrap:prod -w server` executed via Render Shell.

---

### Phase 4: Vercel Setup Checklist (Operator Actions)
- [ ] Vercel project imported from GitHub `Olaya240/story`.
- [ ] Build command set to `npm run build:client`, Output directory to `dist`.
- [ ] `VITE_API_URL` set to Render backend URL (e.g. `https://story-connect-api.onrender.com`).
- [ ] Deployment completed and public URL generated (e.g. `https://story-connect.vercel.app`).
- [ ] `CLIENT_ORIGIN` in Render updated to match the Vercel public URL.

---

### Phase 5: Live Smoke Test Checklist
- [ ] `GET https://YOUR-RENDER-API.onrender.com/health` returns `200 OK` (`{"status":"ok"}`).
- [ ] `GET https://YOUR-RENDER-API.onrender.com/health/ready` returns `200 OK` (`{"status":"ready","database":"connected"}`).
- [ ] Open Vercel URL in Chrome — Login page loads cleanly with luxury hotel styling.
- [ ] Super Administrator logs in with provisioned credentials.
- [ ] Super Administrator dashboard renders live database counts (0 NaN, 0 undefined).
- [ ] Browser console has 0 unhandled runtime errors.
