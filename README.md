# Story Connect

Story Connect is a full-stack employee experience platform for luxury hotels. It centralizes communication, recognition, training, career development, surveys, analytics, and HR operations in a premium SaaS interface.

## Architecture

The repository is a TypeScript monorepo:

- `client`: React 19, Vite, Tailwind CSS v4, React Router, React Query, Framer Motion, Recharts, Lucide icons.
- `server`: Node.js, Express, TypeScript, JWT authentication, Zod validation, Prisma-ready PostgreSQL schema, REST controllers.
- `shared`: Domain types and curated seed data used by both client and server.

The backend currently exposes deterministic demo data through REST endpoints and includes a complete Prisma schema for moving to PostgreSQL persistence. Authentication is JWT-based with role-aware route protection in the API and client.

## Local Setup

```bash
npm install
npm run dev
```

Client: `http://localhost:5173`

API: `http://localhost:4000/api`

Demo credentials:

- `admin@storyconnect.hotel` / `StoryConnect2026!`
- `hr@storyconnect.hotel` / `StoryConnect2026!`
- `manager@storyconnect.hotel` / `StoryConnect2026!`
- `employee@storyconnect.hotel` / `StoryConnect2026!`

## Database

Set `DATABASE_URL` in `server/.env`, then run:

```bash
npm run db:generate
npm run db:migrate
npm run db:seed
```
