# Backend Free Hosting Provider Comparison (2026)

**Project:** Story Connect  
**Objective:** Select a zero-cost, reliable backend hosting provider for Node.js/Docker that does **not** require a paid credit card.

---

## 1. Provider Evaluation Matrix

| Provider | Free Tier Available? | Credit Card Required? | Docker Support? | Public HTTPS Domain? | Supabase Postgres Support? | Cold Start / Sleeping Behavior | Assessment |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **Koyeb** | **Yes** (Free Eco) | **No** (GitHub/Email verification) | **Yes** (Native Dockerfile & Git) | **Yes** (`*.koyeb.app`) | **Yes** (Full outbound TCP) | Sleeps when idle; wakes in ~2-3s on incoming request | **Recommended (Top Choice)** |
| **Hugging Face Spaces (Docker)** | **Yes** (2 vCPU, 16GB RAM) | **No** (Zero credit card) | **Yes** (Any Dockerfile) | **Yes** (`*.hf.space`) | **Yes** (Full outbound TCP) | Always-on or configurable sleep | **Excellent Alternative (High Resources)** |
| **Adaptable.io** | **Yes** (Community Tier) | **No** | **Yes** (Node / Docker) | **Yes** (`*.adaptable.app`) | **Yes** | Sleeps on inactivity | **Viable Alternative** |
| **Render** | Yes (Free Web Service) | **Blocked** (Card verification issues) | Yes | Yes (`*.onrender.com`) | Yes | Sleeps after 15m; wakes in ~50s | ❌ Excluded per user requirements |
| **Fly.io** | Limited Free Allowance | **Yes** (Mandatory card verification) | Yes | Yes (`*.fly.dev`) | Yes | Scales to zero | ❌ Excluded (Requires Card) |
| **Railway** | No permanent free tier | **Yes** (Requires $5/mo minimum) | Yes | Yes (`*.up.railway.app`) | Yes | No sleep on paid | ❌ Excluded (Paid) |

---

## 2. Detailed Candidate Analysis

### Candidate 1: Koyeb (Primary Recommendation)
- **Sign-up:** Sign in with GitHub at [koyeb.com](https://www.koyeb.com). No credit card required for standard free hobby usage.
- **Deployment:** Connects directly to GitHub repo `Olaya240/story`. Auto-detects `Dockerfile` or Node runtime.
- **Port:** Configured via `PORT=4000` (Koyeb automatically maps public HTTPS traffic to the internal port).
- **Environment Variables:** Full web UI for adding `DATABASE_URL`, `DIRECT_URL`, `JWT_SECRET`, `CLIENT_ORIGIN`, `CLOUDINARY_*`.
- **Health Checks:** Built-in TCP and HTTP health check support (`/health`).

### Candidate 2: Hugging Face Spaces (High-Resource Docker Space)
- **Sign-up:** Free at [huggingface.co](https://huggingface.co). No credit card required.
- **Setup:** Create a new Space $\rightarrow$ Select **Docker** SDK $\rightarrow$ Blank Space.
- **Resources:** 2 vCPU, 16 GB RAM (completely free).
- **Port Mapping:** Expose port `7860` (or set `PORT=7860` in environment variables).
- **Environment Variables:** Added under Space **Settings** $\rightarrow$ **Variables and secrets**.
- **Pros:** Exceptional memory allocation, 100% free forever without payment verification.

---

## 3. Final Recommendation

### **Top Choice: Koyeb**
For standard microservice/PaaS behavior with automatic GitHub deployment and seamless URL management, **Koyeb** is the ideal solution.

### **Backup Choice: Hugging Face Docker Space**
If Koyeb asks for any regional verification, **Hugging Face Docker Space** offers an unblockable, 100% card-free deployment platform with 16GB RAM.
