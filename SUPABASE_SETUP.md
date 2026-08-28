# Supabase PostgreSQL Setup Guide

**Project:** Story Connect  
**Scope:** Production PostgreSQL Provisioning & Initialization  
**Target:** Supabase Cloud  

---

## 1. Create a Supabase Project

1. Log in to [Supabase Dashboard](https://supabase.com/dashboard).
2. Click **New project**.
3. Fill in the project details:
   - **Name:** `story-connect`
   - **Database Password:** Enter a strong password (save it securely).
   - **Region:** Select the region closest to your users (e.g., `Central EU (Frankfurt)` or `West EU (Ireland)`).
4. Click **Create new project** and wait ~2 minutes for provisioning to complete.

---

## 2. Obtain Connection Strings

In the Supabase dashboard:
1. Click the green **Connect** button at the top bar.
2. Under **Connection Method**, note two connection strings:

### A. Application Connection String (`DATABASE_URL`)
- Select **Transaction pooler** (Port `6543`).
- Mode: **Transaction** / **IPv4 Pooler**.
- Format:
  ```env
  DATABASE_URL="postgresql://postgres.[PROJECT_REF]:[PASSWORD]@aws-0-[REGION].pooler.supabase.com:6543/postgres?pgbouncer=true"
  ```

### B. Direct Migration Connection String (`DIRECT_URL`)
- Select **Session pooler** (Port `5432`).
- Format:
  ```env
  DIRECT_URL="postgresql://postgres.[PROJECT_REF]:[PASSWORD]@aws-0-[REGION].pooler.supabase.com:5432/postgres"
  ```

> [!IMPORTANT]
> If your password contains special characters (`@`, `#`, `$`, `%`, etc.), ensure they are **URL-encoded** (e.g., `@` becomes `%40`, `#` becomes `%23`).

---

## 3. Configure Environment Variables

In your deployment platform (Backend hosting provider):
1. Set `DATABASE_URL` to the Transaction Pooler URL (with `?pgbouncer=true`).
2. Set `DIRECT_URL` to the Session Pooler URL (port `5432`).

---

## 4. Execute Production Migrations

From your deployment pipeline or local terminal:
```bash
cd server
npx prisma migrate deploy
```
This applies all versioned SQL migrations tracked in `server/prisma/migrations/`.

---

## 5. Execute Production Initial Bootstrap

Run the clean production seeding script:
```bash
npm run db:bootstrap:prod
```
Required environment variables for bootstrap:
- `INITIAL_ADMIN_EMAIL` (e.g., `admin@hotels-story.com`)
- `INITIAL_ADMIN_PASSWORD` (Strong temporary administrator password)

This script provisions:
- Core organizational departments (Executive Leadership, HR, Rooms, F&B, Finance, Spa, Engineering).
- System Super Administrator account (`INITIAL_ADMIN_EMAIL`).
- Foundational course catalogue (Safety, Luxury Guest Experience, Service Recovery, Communication, Wellbeing, Leadership).
- Zero fake recognitions, zero fake survey results, zero dummy activities.

---

## 6. Verification & Health Probes

1. **Database Schema Verification:**
   - In Supabase Dashboard $\rightarrow$ **Table Editor**, verify that all tables (`User`, `Employee`, `Department`, `Course`, `Recognition`, `Survey`, etc.) are created.

2. **Readiness Probe:**
   - Query your backend endpoint:
     ```bash
     curl -i https://<your-backend-domain>/health/ready
     ```
   - Expected Response: `200 OK`
     ```json
     {
       "status": "ready",
       "service": "story-connect-api",
       "database": "connected",
       "timestamp": "2026-08-27T..."
     }
     ```
