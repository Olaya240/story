# Story Connect - Deployment Guide

This guide covers deploying **Story Connect** across production cloud providers:
- **Frontend**: Vercel
- **Backend**: Render
- **Database**: Neon PostgreSQL

---

## 1. Database Setup (Neon PostgreSQL)

1. Sign up / Log in to [Neon.tech](https://neon.tech).
2. Create a new project: `story-connect-db`.
3. Copy your Pooled PostgreSQL connection string from Neon Dashboard:
   ```text
   postgresql://<username>:<password>@ep-sample-12345.us-east-2.aws.neon.tech/neondb?sslmode=require
   ```
4. Run migrations & seed data:
   ```bash
   npx prisma migrate deploy
   npm run db:seed
   ```

---

## 2. Backend Deployment (Render)

1. Log in to [Render.com](https://render.com).
2. Click **New +** -> **Web Service**.
3. Connect your GitHub repository (`story-connect`).
4. Set Build & Start settings:
   - **Root Directory**: `server`
   - **Environment**: `Node`
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `npm run start`
5. Configure Environment Variables in Render Dashboard:
   - `DATABASE_URL`: Your Neon PostgreSQL Connection String
   - `JWT_SECRET`: Secure random 32-character string
   - `CLIENT_ORIGIN`: Your Vercel frontend URL (e.g., `https://story-connect.vercel.app`)
   - `OPENAI_API_KEY`: Your OpenAI API key (optional for AI feature)

---

## 3. Frontend Deployment (Vercel)

1. Log in to [Vercel](https://vercel.com).
2. Import project from GitHub (`story-connect`).
3. Set Framework Preset: `Vite`.
4. Set Root Directory: `client`.
5. Environment Variables:
   - `VITE_API_URL`: Your Render backend service URL (e.g. `https://story-connect-api.onrender.com/api`)
6. Click **Deploy**.

---

## 4. Docker Self-Hosted Deployment

To run the entire stack locally or on an EC2 / VPS instance:
```bash
docker-compose up --build -d
```
The application will be served at `http://localhost:4000`.
