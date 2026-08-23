# STORY CONNECT — PRODUCTION DEPLOYMENT GUIDE

**System:** Story Connect SaaS Enterprise Platform  
**Target Database:** PostgreSQL 16 (Cluster / Managed RDS)  
**Runtime:** Node.js 20 LTS / Docker / Alpine Linux  
**Revision Date:** 2026-08-23  

---

## 1. System Architecture

```
                                [ Cloudflare CDN / WAF ]
                                           │
                                           ▼ (HTTPS :443)
                        [ Load Balancer / Ingress Controller ]
                                           │
                    ┌──────────────────────┴──────────────────────┐
                    ▼                                             ▼
          [ App Node Replica 1 ]                        [ App Node Replica 2 ]
          (Docker / Node 20 LTS)                        (Docker / Node 20 LTS)
          - Express Server :4000                        - Express Server :4000
          - Static React Assets                         - Static React Assets
                    │                                             │
                    └──────────────────────┬──────────────────────┘
                                           │
                                           ▼
                     [ Managed PostgreSQL 16 (Primary + Replica) ]
                     - Automated Daily Backups (S3 Snapshot)
                     - Connection Pooling (PgBouncer)
                     - Multi-AZ High Availability
```

---

## 2. Required Environment Variables

All production environment variables MUST be provided via secure secret manager or container orchestration (e.g. AWS Secrets Manager, Kubernetes Secrets, Doppler, or `.env` on a secured host):

| Variable Name | Required? | Example / Format | Purpose |
|---|---|---|---|
| `NODE_ENV` | **Required** | `production` | Enables production security & logging modes |
| `PORT` | Optional | `4000` | Port for Express API server |
| `CLIENT_ORIGIN` | **Required** | `https://app.hotels-story.com` | Restricts CORS headers to authorized domain |
| `DATABASE_URL` | **Required** | `postgresql://user:pass@host:5432/story_db?schema=public` | Production PostgreSQL connection string |
| `JWT_SECRET` | **Required** | `crypto.randomBytes(64).toString('hex')` (min 32 chars) | Cryptographic signing of authentication tokens |
| `JWT_EXPIRES_IN` | Optional | `12h` | Token expiration lifetime |
| `REFRESH_TOKEN_SECRET` | **Required** | `crypto.randomBytes(64).toString('hex')` | Token refresh verification key |
| `INITIAL_ADMIN_EMAIL` | **Required (Bootstrap)** | `admin@hotels-story.com` | Email for initial Super Admin provision |
| `INITIAL_ADMIN_PASSWORD` | **Required (Bootstrap)** | `[HighEntropyPassword]` | Initial Super Admin password (min 12 chars) |
| `OPENAI_API_KEY` | Optional | `sk-proj-...` | AI Assistant query execution |
| `CLOUDINARY_CLOUD_NAME` | Optional | `story-connect-hotel` | Cloud media storage account |
| `CLOUDINARY_API_KEY` | Optional | `1234567890` | Cloud media upload key |
| `CLOUDINARY_API_SECRET` | Optional | `[SecretKey]` | Cloud media upload secret |
| `BACKUP_S3_BUCKET` | Optional | `story-connect-backups` | Target S3 bucket for off-site database archives |
| `BACKUP_S3_REGION` | Optional | `eu-west-1` | S3 bucket region |

---

## 3. PostgreSQL Database Setup

1. Provision a PostgreSQL 16 instance (AWS RDS, Azure Database for PostgreSQL, Neon, or Docker Compose).
2. Configure database encoding: `UTF8`.
3. Set time zone to `UTC`.
4. Ensure connection pooling allows at least `100` concurrent connections (or place PgBouncer in front).

---

## 4. Prisma Database Migration Procedure

In production, **NEVER** run `prisma db push` or `prisma migrate dev`. Always use controlled deployment migrations:

```bash
# 1. Generate Prisma Client for PostgreSQL target
npm run db:generate -w server

# 2. Apply version-controlled migrations
npm run db:migrate:deploy -w server

# 3. (First Deployment Only) Bootstrap initial super admin and departments:
npm run db:bootstrap:prod -w server
```

---

## 5. Docker Deployment

### 5.1 Using Docker Compose

```bash
# Clone repository and create production .env
cp .env.example .env
# Fill all required production secrets in .env

# Build and start services in detached mode
docker compose -f docker-compose.yml up -d --build

# Verify container health
docker compose ps
```

### 5.2 Building Standalone Docker Image

```bash
# Build production image
docker build -t story-connect:latest .

# Run container with production environment
docker run -d \
  --name story-connect-prod \
  -p 4000:4000 \
  -e NODE_ENV=production \
  -e DATABASE_URL="postgresql://user:pass@dbhost:5432/story_db?schema=public" \
  -e JWT_SECRET="[Your64CharSecret]" \
  -e CLIENT_ORIGIN="https://app.hotels-story.com" \
  story-connect:latest
```

---

## 6. Automated Backup Configuration

The backup suite is provided in `scripts/backup-db.sh`.

### 6.1 Setting Up Daily Cron Job

Add the following to `/etc/cron.d/story-connect-backup`:

```bash
# Run database backup every day at 02:00 UTC
0 2 * * * root /app/scripts/backup-db.sh >> /var/log/story-connect-backup.log 2>&1
```

### 6.2 Off-Site Retention Policy

- Backups are dumped in custom binary format (`pg_dump -F c`), gzipped, and stored locally for **30 days**.
- If `BACKUP_S3_BUCKET` is specified, archives are automatically copied to Amazon S3 Standard-IA.

---

## 7. Disaster Recovery & Restore Procedure

In the event of database failure or corrupted state:

```bash
# 1. Stop application traffic
docker stop story_connect_app

# 2. Execute restore script
./scripts/restore-db.sh /var/backups/story-connect/story_connect_backup_YYYYMMDD_HHMMSS.dump.gz

# 3. Verify restore integrity (Script runs automated table sanity check)
# 4. Restart application
docker start story_connect_app
```

---

## 8. Health Checks & Monitoring

The API provides two dedicated monitoring endpoints:

- **Liveness Probe:** `GET /health`  
  Returns `HTTP 200 OK` if the Express process is accepting HTTP traffic.
- **Readiness Probe:** `GET /health/ready`  
  Executes an active query against PostgreSQL. Returns `HTTP 200 OK` if the database connection pool is healthy, or `HTTP 503 Service Unavailable` if the database is unreachable.

---

## 9. Rollback Procedure

If a deployed version experiences unexpected runtime regressions:

1. **Blue/Green Deployment:** Switch load balancer routing back to the previous Blue container target.
2. **Docker Tag Rollback:**
   ```bash
   docker stop story_connect_app
   docker run -d --name story_connect_app [PreviousImageTag]
   ```
3. **Database Migration Rollback:** If a migration must be reverted, inspect `server/prisma/migrations` and apply the corresponding down-migration script via `psql`.

---

## 10. Production Smoke Test

Execute after every production release:

1. `GET /health` → `200 OK`
2. `GET /health/ready` → `200 OK`
3. Super Admin login via `POST /api/auth/login` → `200 OK` (receives valid JWT)
4. Dashboard data load via `GET /api/dashboard/admin` → `200 OK`
5. Employee directory access via `GET /api/employees` → `200 OK`
6. Recognition leaderboard via `GET /api/recognition/leaderboard` → `200 OK`
7. Verify zero unhandled errors in server stdout logs.
