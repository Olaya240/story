# Story Connect — Enterprise Employee Experience & AI Platform

**Story Connect** is an enterprise-grade Employee Experience & Autonomous AI Platform designed for luxury hotel brands (such as The Ritz-Carlton, Four Seasons, Rosewood, and Aman Resorts). The platform centralizes HR operations, internal communication, employee recognition, luxury training & certification, career development, sentiment surveys, AI assistance, analytics, and administrative controls.

---

## 🌟 Key Features & Modules

### 1. 🤖 AI Everywhere & Autonomous Assistant
- **AI Conversation History**:
  - Fully persistent database-backed chat system stored via Prisma (`Conversation` and `ChatMessage` models).
  - Sidebar management to **Create New Chat**, **Rename**, **Delete**, and load historical conversations.
- **RAG Knowledge Base Policy Assistant**:
  - Retrieval-Augmented Generation for instant answers on hotel policies (leave rules, grooming standards, safety).
- **Embedded AI Capabilities Across All Modules**:
  - **Employee Profile**: `✨ Ask AI About This Employee` (Summarize profiles, highlight strengths, recommend training).
  - **Training**: `🤖 Recommend Next Course`, `📚 Explain Course`, `🎯 Generate Learning Plan`.
  - **Career Development**: `🚀 Generate Career Roadmap`.
  - **Surveys**: `📊 Analyze Survey with AI`.
  - **Recognition**: `❤️ Generate Recognition Message`.
  - **News**: `📰 Generate Internal Announcement`.

### 2. 📊 AI Analytics Dashboard (`/app/ai-analytics`)
- **Platform Administrator Monitoring**: Dedicated dashboard tracking AI performance, usage, and user engagement.
- **4 Key KPI Cards**: Total AI Requests, Active AI Users, Avg Confidence Accuracy, and Avg Response Latency.
- **Interactive Recharts Visualizations**:
  - **Daily Volume Area Chart**: Requests over time trend analysis.
  - **Agent Usage Pie Chart**: Distribution across specialized AI agents.
  - **Intent Analysis Bar Chart**: Breakdown of user intents.
- **Request Audit Logs Table**:
  - Live search filtering by user, agent, or intent.
  - **Drill-down Drawer Modal**: Inspect exact query, generated answer, confidence score, and retrieved RAG sources.
  - **One-click Export CSV**: Export full telemetry reports.

### 3. 📁 File Upload System (Images, PDFs, Videos)
- **Cloudinary SDK Backend**: Native Cloudinary integration (`uploadService.ts`) with `multer` memory storage.
- **Multi-Format Support**: Images (`.png`, `.jpg`, `.webp`), PDFs (`.pdf`), and Videos (`.mp4`, `.webm`).
- **Drag & Drop Upload Modal**: Component (`FileUploadModal.tsx`) with file previews, progress bars, and status feedback.

### 4. 🔔 Real-Time Notification System
- **Database Persistence**: Prisma `Notification` model with read/unread tracking and history storage.
- **Polished UI**: Filter by **All** or **Unread**, mark individual or all as read, and clear notifications with **Framer Motion** smooth exit animations.
- **Header Indicator**: Real-time pulsing unread indicator on top navigation bell.

### 5. 👥 Role-Based Access Control (RBAC) & Governance
- **Super Admin** (`ADMINISTRATOR`): System governance, AI settings, AI analytics dashboard, audit logs, and department management.
- **HR Manager** (`HR_MANAGER`): Employee directory, course authoring, survey management, and analytics.
- **Department Manager** (`DEPARTMENT_MANAGER`): Team performance, recognition, goal approvals, and news announcements.
- **Employee** (`EMPLOYEE`): Personalized dashboard, training, career progress, recognition feed, and surveys.

### 6. 🌙 Luxury Hotel Aesthetics & Dark Mode
- Signature **Luxury Gold Accent (`#C9A227`)** and glassmorphism card styling.
- **Dark Mode Toggle**: Sun/Moon header toggle synced with `ThemeContext` and `localStorage`.
- Micro-animations powered by **Framer Motion**.

---

## 🛠️ Technology Stack

### Frontend
- **Framework**: React 19, TypeScript, Vite
- **Styling**: Tailwind CSS, Luxury Hotel Theme, Dark Mode
- **State & Data Fetching**: TanStack Query (React Query), Axios
- **Charts & Animations**: Recharts, Framer Motion, Lucide Icons
- **Formatting**: React Markdown, Remark GFM, Sonner Toasts

### Backend (Node.js & AI Microservice)
- **Node API**: Express, TypeScript, Zod Validation, Helmet, CORS, Rate Limiting
- **Database & ORM**: PostgreSQL, Prisma ORM
- **Authentication**: JWT, bcryptjs, RBAC Middleware
- **Storage**: Cloudinary SDK / Multer Handler
- **AI Backend**: Python FastAPI microservice (`localhost:8080`), RAG Vector Store, Ollama local inference

---

## 🚀 Quick Start Instructions

### Prerequisites
- Node.js v18+
- npm v9+
- PostgreSQL database server running at `localhost:5432`

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Database & Environment
Copy `.env.example` to `.env` inside `server/` and set your `DATABASE_URL`:
```bash
cd server
Copy-Item .env.example .env
npx prisma db push
```

### 3. Run Typecheck & Verification
```bash
npm run typecheck
```

### 4. Start Development Server
```bash
npm run dev
```
The application will launch with frontend on `http://localhost:5173` and Node API on `http://localhost:4000`.

---

## 🔑 Demo Account Credentials

Default Password for all accounts: `StoryConnect2026!`

| Role | Email | Name |
| :--- | :--- | :--- |
| **Super Admin** | `arthur.pendelton@hotels-story.com` | Arthur Pendelton |
| **Department Manager** | `redoine.elfakir@hotels-story.com` | Redoine El Fakir |
| **Finance Employee** | `alae.chebir@hotels-story.com` | Alae Chebir |
| **Guest Relations** | `rehab.waaziz@hotels-story.com` | Rehab Waaziz |
| **Housekeeping Lead** | `omar.elhaddad@hotels-story.com` | Omar El Haddad |
| **Marketing Coordinator** | `saad.melouni@hotels-story.com` | Saad Melouni |

---

## 🐳 Docker Deployment

```bash
docker-compose up --build -d
```

For cloud deployment details (Vercel, Render, Neon), see [DEPLOYMENT.md](file:///d:/story/DEPLOYMENT.md).
