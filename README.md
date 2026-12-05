# Story Connect

Story Connect is an employee experience platform designed for luxury hospitality teams. It brings common people operations—employee profiles, recognition, learning, surveys, career development and internal communication—into one web application.

> **Project status:** This repository contains the application source and local development configuration. A production deployment, its environment variables and the availability of the AI service are not verified by this README. The standard AI chat is configured for local development; the current Vercel routing does not send `/ai-api` requests to FastAPI.

## Features

- Role-based accounts and employee profiles
- Department directory and administration
- Peer recognition, points and badges
- Learning courses, progress and certificates
- Pulse surveys and survey reporting
- Career paths, mentoring and performance goals
- News, announcements and in-app notifications
- Administrative analytics and audit logs
- Story AI chat and a document knowledge base (separate FastAPI service)

Feature availability depends on configuration and the user’s role. Source code and UI screens do not by themselves prove that a feature is deployed or operational in a remote environment.

## Architecture

| Part | Technology | Role |
| --- | --- | --- |
| Web client | React, TypeScript, Vite | User interface and client-side routing |
| Main API | Node.js, Express, TypeScript | Authentication, business APIs and authorization |
| Main data store | PostgreSQL, Prisma | Application data and schema migrations |
| AI API | FastAPI, Python | Chat and document retrieval endpoints |
| Local AI runtime | Ollama with Mistral | Local language-model inference |
| Vector store | ChromaDB | Local document embeddings and retrieval |

In local development, Vite proxies `/api` to the Node API at port `4000` and `/ai-api` to FastAPI at port `8080` (removing the `/ai-api` prefix). The Vercel configuration routes the SPA and Node API; it does not configure that FastAPI proxy. Production AI therefore requires a separately configured and verified service route.

The project also has two database schema lifecycles: the Node application uses Prisma, while the AI service has a legacy SQLAlchemy schema managed explicitly with Alembic. See [`ai-service/README.md`](ai-service/README.md) before provisioning that schema.

## Requirements

- Node.js **22 or later** and npm
- PostgreSQL for the main application
- Python 3.10 or later for the AI service (use a dedicated virtual environment)
- Ollama and the configured Mistral model for local LLM responses

## Run the web app and API locally

1. Install JavaScript dependencies from the repository root:

   ```sh
   npm install
   ```

2. Create `server/.env` with local settings. At minimum, configure:

   ```dotenv
   NODE_ENV=development
   PORT=4000
   CLIENT_ORIGIN=http://localhost:5173
   DATABASE_URL=postgresql://USER:PASSWORD@localhost:5432/story_connect
   DIRECT_URL=postgresql://USER:PASSWORD@localhost:5432/story_connect
   JWT_SECRET=replace-with-a-unique-random-secret-of-at-least-32-characters
   ```

   Use your own local database credentials and a unique secret. Do not commit `.env` files or real credentials.

3. Generate the Prisma client and apply the development migrations:

   ```sh
   npm run db:generate
   npm run db:migrate
   ```

4. Start the API and Vite client together:

   ```sh
   npm run dev
   ```

   Open the local address printed by Vite (normally `http://localhost:5173`). The API listens on port `4000` by default.

## Run the AI service locally (optional)

The main app can be developed without starting the AI service, but Story AI chat will not be available through the local `/ai-api` proxy until FastAPI is running.

1. Install Ollama, start it and download the configured model:

   ```sh
   ollama pull mistral
   ```

2. In a separate terminal, create a Python environment and install the AI requirements:

   ```powershell
   cd ai-service
   python -m venv .venv
   .\.venv\Scripts\Activate.ps1
   python -m pip install -r requirements.txt
   ```

3. Configure `ai-service/.env`. FastAPI requires a `JWT_SECRET` of at least 32 characters; for authenticated requests it must match the Node API secret. Set `DATABASE_URL` to the intended PostgreSQL database when enabling database-backed chat and context. Ollama defaults to `http://localhost:11434` with model `mistral`.

4. Start FastAPI:

   ```sh
   python -m uvicorn app.main:app --host 0.0.0.0 --port 8080
   ```

   The local Vite proxy forwards `/ai-api/chat/stream` to FastAPI `/chat/stream` and retries `/ai-api/chat` as `/chat` if streaming fails. Provision the AI service’s separate schema explicitly as documented in [`ai-service/README.md`](ai-service/README.md); do not point migrations at a database unless you intend to change it.

## Useful commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Build shared types and start the Node API and Vite client |
| `npm run build` | Build shared, server and client workspaces |
| `npm run typecheck` | Typecheck shared, server and client |
| `npm run lint` | Lint client and server |
| `npm run db:generate` | Generate the Prisma client |
| `npm run db:migrate` | Run Prisma development migrations |
| `npm run db:migrate:deploy` | Apply committed Prisma migrations in deployment workflows |
| `npm run db:seed` | Seed the configured database; review the seed code first |

Automated tests are present in `server/src/tests` and `ai-service/tests`. There is not currently a single root command that runs every test suite. Tests that need PostgreSQL, Redis/Upstash, mail or other external services require the corresponding test setup.

## API routes

- Node/Express API: `/api/*` (including `/api/ai/query`, a separate Node AI endpoint)
- Node health checks: `/health` and `/health/ready`
- FastAPI chat: `/chat` and `/chat/stream`

The Node `/api/ai/query` endpoint is distinct from the FastAPI chat routes. An optional OpenAI integration in the Node endpoint does not automatically serve as a fallback for the FastAPI/Ollama chat flow.

## Configuration and security

- Keep secrets in ignored local `.env` files or a deployment secret manager; never paste credentials into source, documentation or issue reports.
- Production configuration requires a strong `JWT_SECRET`, Upstash Redis settings and SMTP settings according to the server’s validation rules.
- Password reset uses expiring one-time codes and a generic response; the mail provider still needs valid SMTP configuration.
- Uploads validate file metadata and signatures before sending files to Cloudinary; this is not antivirus scanning.
- The AI service includes tenant-scoped retrieval and grounding checks. Its database schema is separate from Prisma and must be provisioned explicitly with Alembic.
- `OPENAI_API_KEY` is optional for the Node AI query route; its presence does not establish that production AI is working.
- Cloudinary credentials are needed for configured file uploads. Validate remote configuration separately before relying on uploads in deployment.

## Repository

[github.com/Olaya240/story](https://github.com/Olaya240/story)
