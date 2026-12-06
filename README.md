# ❄️ SnowPrep AI — Snowflake Data Engineering Interview Copilot

[![Live App](https://img.shields.io/badge/Live%20App-Cloudflare%20Workers-29B5E8?style=for-the-badge&logo=cloudflare&logoColor=white)](https://snowprep-ai.jakeer-basha-0816.workers.dev)
[![PWA Ready](https://img.shields.io/badge/PWA-Installable%20%26%20Offline-10B981?style=for-the-badge)](https://snowprep-ai.jakeer-basha-0816.workers.dev)
[![Zero Build](https://img.shields.io/badge/Frontend-Zero--Build%20HTML%2FCSS%2FJS-F59E0B?style=for-the-badge)](#repository-structure)

**SnowPrep AI** is an end-to-end, personalized **Snowflake Data Engineering Interview Coach** built as an installable, offline-capable **Progressive Web App (PWA)** hosted on **Cloudflare Workers** (free-for-lifetime tier).

Instead of acting as a generic question bank, it analyzes your **Resume**, **Target Company**, **Job Description**, **Years of Experience**, **Interview Date**, and **Weak Areas** to generate a tailored preparation framework—complete with resume risk detection, dynamic internet-fetched mock interviews, STAR & technical evaluation, system design blueprints, and a live readiness dashboard.

---

## ✨ Live URL & Repository

- **Live Web App / PWA:** https://snowprep-ai.jakeer-basha-0816.workers.dev
- **GitHub Repository:** https://github.com/Abhilash-M15/snowprep-ai

---

## 🧭 12-Module Coaching Framework

| Step | Module | What It Does |
| :--- | :--- | :--- |
| **01** | **Intake & Profile** | Never assumes anything. Collects target company, company category, job title, interview date, total & Snowflake experience, known rounds, weak areas, Resume (`.pdf`, `.doc`, `.docx`, or paste), and Job Description. Includes **Reset Intake** and **Load Sample Profile**. |
| **02** | **Resume & Risk Engine** | Computes **Resume Strength**, **Experience Fit**, **Snowflake Match %**, and **JD Match %**. Runs **Resume Risk Detection** (unsupported skills not backed by project bullets, timeline mismatches, missing quantified metrics, buzzwords) and generates likely resume-based questions. |
| **03** | **Company & Web Intel** | Applies **Company Focus Strategy** (*Product*, *Service*, *Startup*, *FAANG*, *Consulting*) and builds targeted search links across Glassdoor, AmbitionBox, LeetCode Discuss, Reddit, Blind, GeeksforGeeks, Medium, and LinkedIn. |
| **04** | **Skill Gap Analyzer** | Compares your Resume against the Job Description and groups gaps into **Critical Missing**, **High Priority**, **Medium Priority**, and **Low Priority** topics. |
| **05** | **Learning Roadmap** | Generates **7-Day Sprint**, **15-Day Balanced**, and **30-Day Mastery** plans with daily topics, question counts, mock durations, and persistent completion checkboxes. |
| **06** | **Tell Me About Yourself** | Produces structured **2-Min (HR)**, **5-Min (Manager)**, and **10-Min (Senior Technical)** scripts from your resume and target role, with one-click copy and text-to-speech playback. |
| **07** | **Adaptive Q&A Lab** | Topic-wise practice across **8 domains** (*Snowflake, SQL, Python, ETL, Airflow, DBT, Data Modeling, System Design*) and **3 difficulty levels** (*Easy, Hard, Super Hard*). |
| **08** | **Mock Interview & Voice** | 5-round interactive simulator with **5 AI Interviewer Personas**, **Web Speech API** voice input, dynamic internet-fetched questions, server-side backup loading, STAR checks, and **first-person Proper Model Answers** whenever an answer is incomplete or needs correction. |
| **09** | **Prediction Engine** | Curated **Top 25 Most Likely** and **Rare but Dangerous** Snowflake interview questions with progress tracking. |
| **10** | **System Design Studio** | Production architecture blueprints for **CDC Pipelines**, **10TB/Day Near Real-Time (<60s SLA)**, **Data Lake / Iceberg**, **Multi-Cloud DR**, and **Enterprise FinOps**. |
| **11** | **Last-Night Revision** | Printable/PDF-exportable cheat sheet covering **25 Snowflake Concepts**, **20 SQL Topics**, and **10 System Design Patterns**. |
| **12** | **Readiness Dashboard** | SVG readiness gauge, domain-level scores (*Snowflake, SQL, Data Modeling, Python, System Design*), and recommended focus areas. |

---

## ⚙️ Key Engineering Features

### 1. Multi-Format Client-Side Resume Parsing
- Strictly accepts **`.pdf`**, **`.doc`**, and **`.docx`** files (rejecting unsupported extensions with an inline warning).
- **`.pdf`**: Parsed across all pages directly in the browser via `pdf.js` (`3.11.174`).
- **`.docx`**: Extracted cleanly via `mammoth.js` (`1.8.0`).
- **`.doc`**: Handled by `extractLegacyDocText()` supporting Word 97–2003 binary OLE2 files (UTF-16LE / ASCII text runs), RTF, HTML, and renamed DOCX payloads.

### 2. Dynamic Internet Question Fetching + Server-Side Backup
- **`POST /api/questions`** in `worker.js` fetches fresh Snowflake & Data Engineering questions from live internet APIs (**StackExchange** and **Dev.to**) tailored to your detected/missing skills, company, and interview round.
- Before saving a new question set (`latest:<profileKey>`), the Worker automatically backs up the previous set to `backup:<profileKey>` (and retains up to 5 prior sets in `history:<profileKey>`) inside **Cloudflare KV (`QUESTIONS_KV`)**.
- **`GET /api/questions?profileKey=...`** retrieves backed-up sets on demand, and browser `localStorage` (`snowprep_question_backup_v1`) acts as a secondary fallback when offline.

### 3. Intelligent Mock Interview Evaluation (Offline + Optional Gemini AI)
- Evaluates answers across **Communication**, **Technical Depth**, **Confidence**, and **STAR** structure (for Managerial/Behavioral rounds).
- Classifies responses as `Strong`, `Incomplete`, or `Incorrect / Needs Correction`. When an answer is incomplete or incorrect, `buildProperAnswer()` generates a **complete, first-person, interview-ready model answer** tailored to your response, followed by a contextual follow-up question.
- Optionally connect your own **Gemini API key** (`gemini-2.5-flash` or `gemini-2.5-pro`) in **⚙ AI & Storage Settings** for live LLM evaluation.

### 4. Global 3-Screen Concurrency Limiter & 30-Min Inactivity Guard
- Backed by a **SQLite-backed Cloudflare Durable Object (`SessionLimiter`)** in `worker.js` (`MAX_SESSIONS = 3`, `IDLE_TIMEOUT_MS = 30 minutes`).
- Each open tab, browser, or device claims a unique `sessionId` via `POST /api/session/claim` (duplicated tabs are detected via `window.name` + `BroadcastChannel` collision checks and assigned a fresh `sessionId`). A **4th concurrent screen** is blocked with a lock overlay until a slot frees up.
- Closing a tab immediately frees its slot via `navigator.sendBeacon('/api/session/release')` on `pagehide`.
- Active screens send throttled heartbeats (`POST /api/session/heartbeat`) every 2 minutes when user activity (`mousemove`, `keydown`, `click`, `scroll`, `touchstart`) is detected. After **30 minutes of inactivity**, the slot is automatically released and the idle screen enters the same 3-slot rejoin loop.

### 5. Installable Offline-Capable PWA
- Configured with `manifest.webmanifest`, scalable maskable `icons/icon.svg`, and `sw.js` (`snowprep-ai-v6`).
- Precaches the app shell for instant offline launch while keeping `/api/*` requests network-first.

---

## 🏗️ System Architecture

```mermaid
flowchart LR
  User["Browser / Installed PWA\n(index.html + app.js + sw.js)"] -->|Static Assets| Assets["Cloudflare Worker\nenv.ASSETS"]
  User -->|"/api/session/*"| Worker["worker.js"]
  Worker --> DO["Durable Object: SessionLimiter\n(SQLite: Max 3 Screens, 30m Idle)"]
  User -->|"/api/questions"| Worker
  Worker -->|"Live Fetch"| Internet["StackExchange API & Dev.to API"]
  Worker <-->|"Backup & History"| KV["Cloudflare KV\nQUESTIONS_KV"]
  User -.->|"Optional BYO Key"| Gemini["Gemini 2.5 API"]
```

---

## 📁 Repository Structure

```text
snowprep-ai/
├── index.html                  # App shell, 12-module navigation, Settings modal, PWA meta tags
├── styles.css                  # Responsive dark UI, gauges, flow diagrams, session lock overlay
├── app.js                      # State management, 12 views, PDF/DOC/DOCX parser, Voice & 3-screen guard
├── manifest.webmanifest        # PWA manifest (standalone mode, icons, theme)
├── sw.js                       # Service Worker (offline app shell precache + network-first APIs)
├── worker.js                   # Cloudflare Worker: ASSETS, SessionLimiter DO, /api/questions
├── wrangler.toml               # Cloudflare Workers + Static Assets + Durable Object SQLite config
├── .assetsignore               # Excludes server/config/doc files from public static assets
├── DEPLOY_CLOUDFLARE.md        # Cloudflare deployment guide
├── icons/
│   └── icon.svg                # Scalable Snowflake PWA icon
├── data/
│   └── knowledge-base.js       # Adaptive Q&A, Company Profiles, Personas, System Designs, Revision Notes
├── engine/
│   └── analyzer.js             # Resume/JD analyzer, Risk Detector, Roadmap, TMAY, Evaluator, Readiness
└── functions/
    └── api/
        └── questions.js        # Cloudflare Pages Function alternative for /api/questions
```

---

## 🚀 Running Locally & Deploying

### Run Locally
Open `index.html` directly in Chrome or Edge—no Node.js, Python, or build step required. *(Note: Server-side 3-screen limiting and `/api/questions` KV backup activate when deployed to Cloudflare Workers.)*

### Deploy to Cloudflare Workers (Free for Lifetime)
1. Push this repository to GitHub and connect it in **Cloudflare Dashboard → Workers & Pages → Create → Workers**.
2. Keep **Build command** empty and **Deploy command** as `npx wrangler deploy`.
3. `SessionLimiter` (SQLite Durable Object) is provisioned automatically via `wrangler.toml`.
4. *(Optional for Server-Side Question Backup)* Create a KV namespace named `QUESTIONS_KV` under **Storage & databases → KV**, then bind it in **Worker → Settings → Bindings → Add → KV namespace** with variable name `QUESTIONS_KV`.

---

## 🔒 Session & Data Controls

- **↺ Reset Intake:** Clears only the Step 1 form fields (`Candidate & Target Role Intake`).
- **↺ Complete Reset (Session):** Resets the current browser session (profile, roadmap progress, mock history, practiced questions) while preserving your optional Gemini API key and leaving server-side KV backups untouched.
- **Clear All Saved Data (Settings Modal):** Wipes `localStorage` for the app.
