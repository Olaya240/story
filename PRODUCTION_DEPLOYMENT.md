# Story Connect — Production Deployment Architecture & Runbook

**Date:** 2026-08-27  
**Architecture:** Zero-Cost Cloud Architecture (Vercel + Koyeb + Supabase)  

---

## 1. System Architecture

```
                    ┌─────────────────────────┐
                    │      Vercel Edge        │
                    │   React 19 + Vite 6     │
                    │  https://story-connect  │
                    │      .vercel.app        │
                    └───────────┬─────────────┘
                                │ HTTPS API Requests
                                │ (Bearer JWT Auth)
                                ▼
                    ┌─────────────────────────┐
                    │     Koyeb / Docker      │
                    │   Node.js 20 Express    │
                    │   Prisma ORM Client     │
                    │  https://api-story...   │
                    │        .koyeb.app       │
                    └───────────┬─────────────┘
                                │ PostgreSQL Protocol
                                │ (Port 6543 / 5432)
                                ▼
                    ┌─────────────────────────┐
                    │     Supabase Cloud      │
                    │  PostgreSQL Database    │
                    │  (EU Central / Ireland) │
                    └─────────────────────────┘
```

---

## 2. Complete End-to-End Deployment Sequence

```mermaid
sequenceDiagram
    autonumber
    actor DevOps as Lead DevOps Engineer
    participant Supabase as Supabase (PostgreSQL)
    participant Koyeb as Koyeb (Backend API)
    participant Vercel as Vercel (Frontend UI)
    
    DevOps->>Supabase: 1. Provision Database & Copy Connection Strings
    DevOps->>Koyeb: 2. Deploy Docker Web Service from GitHub Repo
    DevOps->>Koyeb: 3. Configure Env Vars (DATABASE_URL, DIRECT_URL, JWT_SECRET, CLIENT_ORIGIN)
    Koyeb->>Supabase: 4. Auto-run 'prisma migrate deploy' during startup
    Koyeb-->>DevOps: 5. Provide Public Backend URL (https://<app>.koyeb.app)
    DevOps->>Vercel: 6. Deploy Frontend UI with VITE_API_URL=https://<app>.koyeb.app
    Vercel-->>DevOps: 7. Provide Public Frontend URL (https://<app>.vercel.app)
    DevOps->>Koyeb: 8. Update CLIENT_ORIGIN=https://<app>.vercel.app
    DevOps->>Koyeb: 9. Run 'npm run db:bootstrap:prod' for initial Admin & Courses
    DevOps->>Koyeb: 10. Verify /health and /health/ready
    DevOps->>Vercel: 11. Run E2E Smoke Tests (Login, RBAC, Navigation)
```

---

## 3. Step-by-Step Execution Guide

### Step A: Push Repository to GitHub
```powershell
cd d:\story
git add .
git commit -m "chore: prepare production deployment configuration"
git push origin main
```

---

### Step B: Backend Deployment on Koyeb

1. Go to [koyeb.com](https://www.koyeb.com) and log in with GitHub.
2. Click **Create Service** $\rightarrow$ Select **GitHub**.
3. Choose repository: `Olaya240/story`.
4. Deployment Settings:
   - **Builder:** Dockerfile (Path: `Dockerfile`)
   - **Instance Type:** `Eco / Nano` (Free tier)
   - **Port:** Set to `4000` (Protocol: `HTTP`).
   - **Health Check:** Path `/health` (Port `4000`).
5. Add Environment Variables:
   - `NODE_ENV` = `production`
   - `PORT` = `4000`
   - `DATABASE_URL` = `<SUPABASE_TRANSACTION_POOLER_URL>` (Port 6543 with `?pgbouncer=true`)
   - `DIRECT_URL` = `<SUPABASE_DIRECT_SESSION_URL>` (Port 5432)
   - `JWT_SECRET` = `<GENERATE_64_BYTE_HEX_SECRET>`
   - `JWT_EXPIRES_IN` = `12h`
   - `REFRESH_TOKEN_SECRET` = `<GENERATE_SECOND_64_BYTE_HEX_SECRET>`
   - `CLIENT_ORIGIN` = `<SET_AFTER_VERCEL_DEPLOYMENT>` (Set to your exact frontend domain, e.g. `https://story-connect.vercel.app`)
   - `CLOUDINARY_CLOUD_NAME` = `<CLOUDINARY_CLOUD_NAME>` (Optional)
   - `CLOUDINARY_API_KEY` = `<CLOUDINARY_API_KEY>` (Optional)
   - `CLOUDINARY_API_SECRET` = `<CLOUDINARY_API_SECRET>` (Optional)
   - `INITIAL_ADMIN_EMAIL` = `admin@hotels-story.com`
   - `INITIAL_ADMIN_PASSWORD` = `<STRONG_ADMIN_PASSWORD>`
6. Click **Deploy**.
7. Copy your assigned backend URL (e.g. `https://<your-service>.koyeb.app`).

---

### Step C: Frontend Deployment on Vercel

1. Go to [vercel.com](https://vercel.com) and click **Add New...** $\rightarrow$ **Project**.
2. Import repository `Olaya240/story`.
3. Project Settings:
   - **Framework Preset:** `Vite`
   - **Root Directory:** `./`
   - **Build Command:** `npm run build:client`
   - **Output Directory:** `dist`
4. Add Environment Variable:
   - `VITE_API_URL` = `https://story-connect-api-yourname.koyeb.app`
5. Click **Deploy**.
6. Copy your production frontend URL (e.g. `https://story-connect.vercel.app`).

---

### Step D: Lock Down CORS & Run Production Bootstrap

1. **Lock Down Backend CORS:**
   In Koyeb Dashboard $\rightarrow$ Environment Variables $\rightarrow$ Update `CLIENT_ORIGIN`:
   ```text
   CLIENT_ORIGIN=https://story-connect.vercel.app
   ```
   Save and redeploy.

2. **Run Production Bootstrap (Initial Admin & Clean Courses):**
   In terminal or deployment console:
   ```bash
   npm run db:bootstrap:prod
   ```
   *(Or connect to the database and verify Super Administrator login credentials).*

---

## 4. Verification & Testing Matrix

### 1. Health & Database Checks
- **Liveness:** `GET https://<backend>/health` $\rightarrow$ `{"status":"ok"}`
- **Readiness:** `GET https://<backend>/health/ready` $\rightarrow$ `{"status":"ready","database":"connected"}`

### 2. Authentication & RBAC Verification
- Log in as Super Admin (`admin@hotels-story.com`).
- Verify token is saved in `localStorage.getItem("story-token")`.
- Verify role restrictions:
  - **Employee:** Cannot view Admin Center or modify org settings.
  - **Manager:** Can view Department recognition and team members.
  - **HR Manager:** Can access HR analytics and survey builder.
  - **Administrator:** Full enterprise governance access.

### 3. IDOR & Access Control Check
- Verify that users cannot access `/api/profile/:id` or edit other employees' data unless authorized by role.
