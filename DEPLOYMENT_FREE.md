# STORY CONNECT — $0-COST PRODUCTION DEPLOYMENT GUIDE
## Architecture: Vercel (Frontend) + Render (Backend Web Service) + Supabase (PostgreSQL)

---

## 1. System Architecture Overview

```
[ Clients / Mobile / Browsers ]
             │
             ▼
    [ Vercel CDN & Edge ] (React 19 + Vite Frontend SPA)
             │
             ▼ HTTPS API calls (via VITE_API_URL)
   [ Render Web Service ] (Node.js 20 / Express / Docker / Prisma)
             │
             ▼ PostgreSQL Pooler (via DATABASE_URL)
 [ Supabase Cloud Database ] (PostgreSQL 16 Engine)
```

| Component | Host / Tier | Cost | Responsibilities |
|---|---|---|---|
| **Frontend** | **Vercel** (Hobby Plan) | **$0/mo** | Global CDN distribution, SPA routing, SSL, static caching |
| **Backend** | **Render** (Free Web Service) | **$0/mo** | Express API, Docker container, JWT auth, rate limiting, health probes |
| **Database** | **Supabase** (Free Tier) | **$0/mo** | Managed PostgreSQL 16 database, automated backups, SSL connections |

---

## 2. Step 1: Create Supabase PostgreSQL Database

1. Sign up / Log in to [Supabase](https://supabase.com).
2. Click **New Project**:
   - **Name:** `story-connect-db`
   - **Database Password:** Choose a strong, random password.
   - **Region:** Choose the region closest to your target users (e.g. `eu-central-1` Frankfurt or `us-east-1` N. Virginia).
3. Once provisioned, go to **Project Settings** → **Database**:
   - Locate the **Connection String** section.
   - Select **URI** mode.
   - For serverless / free container compatibility, select **Transaction Pooler** (port `6543`) or **Direct Connection** (port `5432`).
   - Copy the string:
     ```
     postgresql://postgres.[project-ref]:[YOUR-PASSWORD]@aws-0-[region].pooler.supabase.com:6543/postgres?pgbouncer=true
     ```

---

## 3. Step 2: Deploy Backend to Render Free Web Service

1. Sign up / Log in to [Render](https://render.com).
2. Click **New +** → **Web Service**.
3. Connect your GitHub repository: `https://github.com/Olaya240/story`.
4. Configure the Web Service:
   - **Name:** `story-connect-api`
   - **Region:** Match your Supabase region (e.g. `Frankfurt (EU Central)` or `Oregon (US West)`).
   - **Runtime:** `Docker`
   - **Dockerfile Path:** `./Dockerfile`
   - **Plan Type:** `Free`
   - **Health Check Path:** `/health`
5. Go to **Environment Variables** and add:

| Key | Example Value | Description |
|---|---|---|
| `NODE_ENV` | `production` | Enables production error handling & optimized logging |
| `DATABASE_URL` | *(paste Supabase Connection String)* | Database URI with password |
| `CLIENT_ORIGIN` | `https://story-connect.vercel.app` | Vercel production frontend origin for CORS |
| `JWT_SECRET` | *(generate 64-char hex)* | Token signing secret |
| `JWT_EXPIRES_IN` | `12h` | Session token lifetime |
| `REFRESH_TOKEN_SECRET` | *(generate 64-char hex)* | Refresh token secret |
| `INITIAL_ADMIN_EMAIL` | `admin@hotels-story.com` | First super administrator email |
| `INITIAL_ADMIN_PASSWORD` | *(strong password)* | First super administrator password |

> **Generate JWT secrets in terminal:**
> ```bash
> node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
> ```

6. Click **Deploy Web Service**.
7. During startup, the Docker entrypoint automatically runs:
   ```bash
   npx prisma migrate deploy
   ```
8. When deployment finishes, copy your Render URL: `https://story-connect-api.onrender.com`.

### Run Initial Production Bootstrap on Render
Once the service is active, open the **Shell** tab in Render dashboard and run:
```bash
npm run db:bootstrap:prod -w server
```
*This idempotently seeds the 7 hotel departments, foundational courses, and the initial Administrator account with zero fake data.*

---

## 4. Step 3: Deploy Frontend to Vercel

1. Sign up / Log in to [Vercel](https://vercel.com).
2. Click **Add New...** → **Project**.
3. Import your GitHub repository (`Olaya240/story`).
4. Configure the project:
   - **Framework Preset:** `Vite`
   - **Root Directory:** `./`
   - **Build Command:** `npm run build:client`
   - **Output Directory:** `dist`
5. Under **Environment Variables**, add:

| Key | Value |
|---|---|
| `VITE_API_URL` | `https://story-connect-api.onrender.com` |

*(Replace with your actual Render service URL).*

6. Click **Deploy**.
7. Vercel builds the bundle and assigns a public URL (e.g. `https://story-connect.vercel.app`).
8. If the assigned URL differs from your Render `CLIENT_ORIGIN`, update `CLIENT_ORIGIN` in Render's **Environment** tab.

---

## 5. Step 4: Live Verification & Health Checks

Once both services are deployed:

1. **Test Liveness:**
   ```bash
   curl -I https://story-connect-api.onrender.com/health
   # Expected: HTTP 200 OK ({"status":"ok"})
   ```
2. **Test PostgreSQL Connectivity:**
   ```bash
   curl -I https://story-connect-api.onrender.com/health/ready
   # Expected: HTTP 200 OK ({"status":"ready","database":"connected"})
   ```
3. **Open Frontend:**
   Navigate to `https://story-connect.vercel.app` in Chrome.
   - Login with `admin@hotels-story.com` and your provisioned `INITIAL_ADMIN_PASSWORD`.
   - Verify real database data rendering with zero console errors.

---

## 6. Free-Tier Characteristics & Limitations

1. **Render Free Sleep Cycle:**
   - Free instances spin down after 15 minutes of inactivity.
   - The first request after sleep takes 30–50 seconds to wake up.
   - Subsequent requests respond in sub-50ms.
   - *Tip:* Free uptime monitoring services (like UptimeRobot or Cron-job.org) can ping `/health` every 10 minutes to prevent sleeping.

2. **Supabase Inactivity Pausing:**
   - Free Supabase databases pause if inactive for 7 consecutive days.
   - Story Connect active usage prevents pausing.

3. **In-Memory Rate Limiting:**
   - Rate limiting (30 auth / 15m; 1000 general / 15m) operates in-memory per container instance.
   - Perfect for single-instance free-tier deployment.
