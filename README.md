# Dayframe — Task & Productivity Management System

A full-stack, responsive task and productivity management web application built with **React**, **Node.js / Express**, **MongoDB (Mongoose)**, and modular **AI Assistance** (Google Gemini, OpenAI, or a built-in Mock AI fallback).

- **Live Deployed Application:** https://dayframe-kqpk.onrender.com
- **GitHub Repository:** https://github.com/alokmeshram2508-stack/Dayframe

---

## Features

### Frontend (`frontend/`)
- **Authentication & Preview Showcase:** User registration and login screens with validation, password visibility toggle, protected routes, mini Kanban preview showcase, and JWT session persistence.
- **Responsive Workspace & Themes:** Collapsible mobile navigation drawer, Light/Dark theme switcher, gradient Workspace Hero overview, and adaptive Grid/Flexbox layouts across desktop and mobile (`390px+`).
- **Kanban Board & List View Toggle:** Switch between an interactive drag-and-drop **Kanban Board** (**To Do**, **In Progress**, **Completed**) and a **List View** (persisted per browser), with per-column creation and 1-click **Start**, **Complete**, and **Reopen** actions.
- **Quick Capture & Task Management:** Instant **Quick Capture** bar (plain add or 1-click **Auto-plan**), **priority** (`low`, `medium`, `high`, `urgent`), **status**, **deadlines** (overdue and due-soon alerts), **custom categories**, and expandable inline **action steps**.
- **Search, Filtering & Sorting:** Debounced text search, filters by status/priority/category/overdue, and sorting by creation date, deadline, priority rank, title, or last update.
- **Statistics & Progress Tracking:** Clickable KPI cards, SVG gradient completion ring, workflow status distribution bar, action-step completion progress, and priority/category progress breakdowns.
- **AI Productivity Assistance:** Draft task descriptions with effort estimates and auto-suggested priority, generate duplicate-free actionable step breakdowns, and review **Daily Focus** recommendations with loading and error/retry states.

### Backend (`backend/`)
- **RESTful API:** Modular `routes → validators → controllers → services → models` architecture with Zod request validation and centralized error handling.
- **Authentication & Data Isolation:** Password hashing with `bcryptjs`, JWT Bearer auth, rate limiting on `/api/auth`, and strict per-user ownership checks across tasks and categories.
- **MongoDB Schemas & Relationships:**
  - `User` (`name`, unique lowercase `email`, hashed `password`, `role`)
  - `Category` (`name`, `nameNormalized` unique per user, `color`, `icon`, `user` ref `User`)
  - `Task` (`title`, `description`, `status`, `priority`, `priorityRank`, `dueDate`, `category` ref `Category`, `user` ref `User`, `steps[]`, `aiAssisted`, `completedAt`)

---

## Screenshots

### Authentication & Kanban Preview
![Dayframe Login Showcase](screenshots/login-showcase.png)

### Dashboard — Kanban Board View (Light & Dark Themes)
![Dashboard Kanban Light](screenshots/dashboard-kanban-light.png)
![Dashboard Kanban Dark](screenshots/dashboard-kanban-dark.png)

### Compact List View & Quick Capture Auto-Plan
![Dashboard List View](screenshots/dashboard-list-view.png)

### Responsive Mobile View (`390px`)
<img src="screenshots/mobile-responsive.png" alt="Dayframe Mobile Responsive View" width="320" />

- **Demo Recording:** [screenshots/recording.mp4](screenshots/recording.mp4)

---

## Technologies Used

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, React Router DOM 7, Vite 6, Lucide React, Custom CSS (CSS variables, Light/Dark themes, Responsive Grid/Flexbox), Context API, Native `fetch` |
| **Backend** | Node.js (ES Modules), Express.js 4, Zod, Helmet, CORS, `express-rate-limit`, Morgan, `dotenv` |
| **Database & ODM** | MongoDB, Mongoose 8 (`$facet` aggregations, compound indexes), `mongodb-memory-server` (dev/test fallback) |
| **Authentication & Security** | JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, Bearer Auth Middleware, Environment-based Secret Configuration |
| **AI Integration** | Google Gemini REST API (`gemini-2.5-flash`), OpenAI-compatible Chat Completions REST API, Built-in Mock AI fallback provider |
| **Testing & Tooling** | Node.js Test Runner (`node --test`) + Supertest, Vitest + React Testing Library + `jsdom`, `concurrently` |

---

## Project Structure

```text
├── .dockerignore
├── .editorconfig
├── .gitignore
├── Dockerfile                    # Multi-stage production build (frontend + backend)
├── package.json                  # Root orchestration scripts (dev, build, test)
├── README.md
├── screenshots/                  # Application screenshots & demo recording.mp4
├── scripts/
│   └── build.mjs                 # Installs backend + frontend (incl. Vite) when deploying on Render/CI
├── frontend/                     # React + Vite web application
│   ├── .env.example
│   ├── README.md
│   ├── index.html
│   ├── package.json
│   ├── vercel.json               # Vercel SPA rewrite rules
│   ├── vite.config.js
│   └── src/
│       ├── api/                  # Fetch client & endpoint wrappers (auth, task, category, ai)
│       ├── components/           # Reusable UI grouped by domain (auth, common, dashboard, layout, tasks incl. TaskBoard.jsx)
│       ├── context/              # AuthContext, ThemeContext, ToastContext
│       ├── hooks/                # Custom hooks (useDashboardData, useDebounce)
│       ├── pages/                # LoginPage, RegisterPage, DashboardPage, NotFoundPage
│       ├── styles/               # Design tokens (tokens.css) & responsive styles (global.css)
│       ├── tests/                # Vitest + React Testing Library specs
│       ├── utils/                # Date & display helpers
│       ├── App.jsx
│       └── main.jsx
└── backend/                      # Node.js + Express + MongoDB REST API
    ├── .env.example
    ├── README.md
    ├── api/                      # Vercel serverless Express entry point (index.js)
    ├── package.json
    ├── vercel.json               # Vercel backend rewrite configuration
    ├── src/
    │   ├── config/               # Environment validation (env.js) & DB connection (db.js)
    │   ├── controllers/          # HTTP request/response handlers
    │   ├── middleware/           # JWT auth, Zod validation, centralized error handler
    │   ├── models/               # Mongoose schemas (User, Category, Task)
    │   ├── routes/               # Central API router (index.js) & feature routers
    │   ├── services/             # Business logic + ai/ provider layer
    │   ├── utils/                # AppError, asyncHandler, JWT helpers
    │   ├── validators/           # Zod schemas
    │   ├── app.js                # Express app factory
    │   └── server.js             # Entry point
    └── tests/                    # Supertest + Node test integration suite
```

---

## Database Schema (`backend/src/models/`)

### `User`
| Field | Type | Constraints / Notes |
| --- | --- | --- |
| `name` | `String` | Required, trimmed, 2–80 chars |
| `email` | `String` | Required, unique, lowercase, trimmed, email format |
| `password` | `String` | Required, min 6 chars, `select: false`, hashed via `bcryptjs` pre-save hook |
| `role` | `String` | Enum: `'user' \| 'admin'`, default `'user'` |
| `createdAt`, `updatedAt` | `Date` | Mongoose timestamps |

### `Category`
| Field | Type | Constraints / Notes |
| --- | --- | --- |
| `name` | `String` | Required, trimmed, 1–40 chars |
| `nameNormalized` | `String` | Lowercase trimmed name; unique compound index `{ user: 1, nameNormalized: 1 }` |
| `color` | `String` | 6-digit hex color (default `#4f46e5`) |
| `icon` | `String` | Icon identifier (default `'folder'`) |
| `user` | `ObjectId` | Ref `User`, required, indexed |

### `Task`
| Field | Type | Constraints / Notes |
| --- | --- | --- |
| `title` | `String` | Required, trimmed, 1–160 chars |
| `description` | `String` | Optional, trimmed, max 4000 chars |
| `status` | `String` | Enum: `'todo' \| 'in_progress' \| 'completed'`, default `'todo'` |
| `priority` | `String` | Enum: `'low' \| 'medium' \| 'high' \| 'urgent'`, default `'medium'` |
| `priorityRank` | `Number` | Derived `1..4` (`low: 1 .. urgent: 4`) for native MongoDB priority sorting |
| `dueDate` | `Date \| null` | Optional deadline (date-only inputs normalized to `23:59:59.999Z`) |
| `category` | `ObjectId \| null` | Ref `Category` (verified to belong to `user`; cleared to `null` if category deleted) |
| `user` | `ObjectId` | Ref `User`, required, indexed |
| `steps` | `Array` | Up to 30 `{ _id, text, completed }` subdocuments |
| `aiAssisted` | `Boolean` | Default `false` |
| `completedAt` | `Date \| null` | Automatically set when status becomes `'completed'` |

---

## REST API Documentation (`http://localhost:5000/api`)

All protected routes require `Authorization: Bearer <jwt_token>`. Responses follow `{ success: true, data }` or `{ success: false, error: { code, message, details? } }`.

### Health & Authentication
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Server health, MongoDB status, and active AI mode |
| `POST` | `/api/auth/register` | Public | Register user (`name`, `email`, `password`), seed 4 starter categories, return JWT |
| `POST` | `/api/auth/login` | Public | Authenticate user (`email`, `password`) and return JWT |
| `GET` | `/api/auth/me` | Bearer | Get current authenticated user profile |

### Tasks & Analytics
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/tasks` | Bearer | List user tasks (`search`, `status`, `priority`, `category`, `overdue`, `sortBy`, `sortOrder`, `page`, `limit`) |
| `GET` | `/api/tasks/stats` | Bearer | Aggregated totals, overdue/due-soon counts, completion rate, priority & category breakdowns |
| `POST` | `/api/tasks` | Bearer | Create a task (`title`, `description?`, `status?`, `priority?`, `dueDate?`, `category?`, `steps?`) |
| `GET` | `/api/tasks/:id` | Bearer | Get single owned task |
| `PATCH` | `/api/tasks/:id` | Bearer | Partially update owned task or toggle steps/status |
| `DELETE` | `/api/tasks/:id` | Bearer | Delete owned task |

### Categories
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/categories` | Bearer | List user categories with task counts |
| `POST` | `/api/categories` | Bearer | Create category (`name`, `color?`, `icon?`) |
| `PATCH` | `/api/categories/:id` | Bearer | Update owned category |
| `DELETE` | `/api/categories/:id` | Bearer | Delete owned category and set affected tasks' `category` to `null` |

### AI Assistance
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/api/ai/generate-description` | Bearer | Draft description, suggested priority, and effort estimate (`title`, `categoryName?`, `priority?`) |
| `POST` | `/api/ai/breakdown` | Bearer | Break a task into 3–8 sequential action steps (`title`, `description?`, `maxSteps?`) |
| `POST` | `/api/ai/daily-brief` | Bearer | Generate priority recommendations and focus tips from open tasks (`focusArea?`) |

---

## External APIs & AI Tools Used

- **Google Gemini API (`generateContent`):** Supported via `AI_PROVIDER=gemini` (defaults to `gemini-2.5-flash`).
- **OpenAI Chat Completions API:** Supported via `AI_PROVIDER=openai` (defaults to `gpt-4o-mini`, or custom `AI_BASE_URL`).
- **Built-in Mock AI Provider:** Rule-based local engine (`backend/src/services/ai/mock.provider.js`) active when no external `AI_API_KEY` is set.
- **Development & Cloud Services:** Google Antigravity (AI coding assistant used during development and QA), MongoDB Atlas (cloud database), and Render (live deployment).

---

## Application Architecture & Major Technical Decisions

### 1. Layered Backend Separation (`routes → validators → controllers → services → models`)
- **Decision:** Keep Express route definitions, Zod schema validation (`validate.middleware.js`), thin HTTP controllers, and Mongoose business logic in separate layers, with `createApp(config)` accepting runtime configuration via dependency injection.
- **Why:** Decouples HTTP transport from business rules, prevents Mongoose/MongoDB logic from leaking into routes, and enables fast isolated API tests without global singleton side effects.

### 2. MongoDB Schema Relationships & Native Priority/Deadline Sorting
- **Decision:** Model `User`, `Category`, and `Task` as separate Mongoose collections with `ObjectId` references (`Task.user → User`, `Task.category → Category`, `Category.user → User`), compound indexes (`{ user: 1, status: 1, dueDate: 1 }`, `{ user: 1, nameNormalized: 1 }`), and a derived `priorityRank` (`1..4`) stored on `Task`.
- **Why:**
  - Enforces strict per-user data isolation and cross-user category ownership checks (`INVALID_CATEGORY`).
  - Allows MongoDB to sort tasks natively by true priority (`urgent > high > medium > low`) rather than alphabetical string order, and uses an aggregation `$facet` in `getTaskStats` to compute totals, overdue counts, completion rates, and category/priority breakdowns in a single query.
  - Deleting a category safely detaches affected tasks (`category: null`) instead of leaving broken references.

### 3. Input Validation & Normalized Error Responses
- **Decision:** Validate every `body`, `query`, and `params` payload upfront via Zod schemas and forward failures through `asyncHandler` to a central error middleware.
- **Why:** Guarantees consistent `{ success: false, error: { code, message, details? } }` responses across Zod validation errors, Mongoose `CastError`/`ValidationError`/duplicate key (`11000`) conflicts, JWT auth errors, and upstream AI HTTP errors.

### 4. Provider-Agnostic AI Layer & Documented Mock AI Service
- **Decision:** Abstract AI features behind `backend/src/services/ai/ai.service.js`, routing to `external.provider.js` (Google Gemini or OpenAI REST APIs via native `fetch` with `AbortSignal.timeout`) when an external key is configured, or `mock.provider.js` when no API key is present.
- **Why:** Keeps external API keys strictly server-side in `.env`, supports swapping between Gemini and OpenAI without touching frontend or controller code, normalizes varying LLM step formats, and lets reviewers run and test every AI workflow locally even without a paid API key.

#### Mock AI Service (`backend/src/services/ai/mock.provider.js`)
- Automatically active when `AI_API_KEY` is blank or `AI_PROVIDER=mock` (and labels responses with `mode: "mock"`, `provider: "mock"`).
- Matches task titles and category context across 11 domain playbooks (engineering, design, interviews, finance, reports/meetings, study, calls/follow-ups, shopping/errands, travel, home/chores, fitness) to generate tailored checklists, priority suggestions, and focus-area rankings from the user's open MongoDB tasks.

### 5. Frontend State & Reusable Component Architecture
- **Decision:** Use React Context (`AuthContext`, `ThemeContext`, `ToastContext`) for cross-cutting state, custom hooks (`useDashboardData`, `useDebounce`) to separate data fetching from presentation, and CSS design tokens (`tokens.css`) for light/dark theming and mobile responsiveness.
- **Why:** Keeps page components focused on layout and modal coordination, avoids heavy third-party state boilerplate, and prevents UI flicker or tight coupling between components and `fetch` calls.

---

## Environment Configuration

### Backend (`backend/.env`)
Copy `backend/.env.example` to `backend/.env` and configure:

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `PORT` | No | `5000` | Express API listening port |
| `NODE_ENV` | No | `development` | `development`, `test`, or `production` |
| `CLIENT_URL` | No | `http://localhost:5173` | Allowed CORS origin(s) |
| `MONGODB_URI` | Yes (prod) | `mongodb://127.0.0.1:27017/dayframe` | MongoDB / Atlas URI, or `memory` in dev |
| `ALLOW_MEMORY_DB_FALLBACK` | No | `false` | When `true` in non-production, falls back to `mongodb-memory-server` |
| `JWT_SECRET` | **Yes** | — | Random secret string (minimum 16 characters) |
| `JWT_EXPIRES_IN` | No | `7d` | JWT expiration duration |
| `AI_PROVIDER` | No | `mock` | `mock`, `gemini`, or `openai` (auto-detects `gemini` for `AIza...` keys) |
| `AI_API_KEY` | No | `""` | API key for Gemini or OpenAI (also accepts `GEMINI_API_KEY` / `OPENAI_API_KEY`) |
| `AI_MODEL` | No | Provider default | Optional model override (`gemini-2.5-flash`, `gpt-4o-mini`, etc.) |
| `AI_BASE_URL` | No | Provider default | Optional custom API base URL |
| `AI_TIMEOUT_MS` | No | `15000` | Upstream AI request timeout in milliseconds |

### Frontend (`frontend/.env`)
Copy `frontend/.env.example` to `frontend/.env` only if deploying the frontend separately from the Vite `/api` proxy:

| Variable | Default | Description |
| --- | --- | --- |
| `VITE_API_URL` | `/api` | Base URL for backend API requests |

---

## Installation & Running Locally

### 1. Install Dependencies
```bash
npm run install:all
```

### 2. Configure Environment Variables
```bash
cp backend/.env.example backend/.env
```
Edit `backend/.env` and set a strong `JWT_SECRET` (at least 16 characters). Optionally set your `MONGODB_URI` and `AI_PROVIDER=gemini` + `AI_API_KEY=...`.

### 3. Start Development Servers
```bash
npm run dev
```
- **Frontend:** `http://localhost:5173`
- **Backend API:** `http://localhost:5000/api`

### 4. Run Tests & Production Build
```bash
npm test
npm run build
```

---

## Deploying on Vercel

This repository includes ready-to-use Vercel configuration files for deploying both `backend/` and `frontend/` as separate Vercel projects from the same GitHub repository:

### 1. Database (MongoDB Atlas)
Create a free cluster on MongoDB Atlas, allow network access (`0.0.0.0/0` for serverless hosting), and copy your `mongodb+srv://...` connection string.

### 2. Deploy Backend (`Root Directory: backend`)
- Uses `backend/vercel.json` and `backend/api/index.js`.
- Set Environment Variables in Vercel:
  - `NODE_ENV=production`
  - `MONGODB_URI=<your-mongodb-atlas-uri>`
  - `JWT_SECRET=<random-secret-at-least-16-chars>`
  - `CLIENT_URL=<your-frontend-vercel-url>` (add after deploying the frontend, then redeploy)
  - Optional AI: `AI_PROVIDER=gemini` (or `openai`) and `AI_API_KEY=<your-key>`

### 3. Deploy Frontend (`Root Directory: frontend`)
- Uses `frontend/vercel.json` for React Router SPA rewrites (Framework Preset: **Vite**).
- Set Environment Variable in Vercel:
  - `VITE_API_URL=https://<your-backend-vercel-domain>/api`

---

## All-in-One Deployment (Single Server + Docker)

In production, Express automatically serves `frontend/dist` alongside `/api/*` when `frontend/dist/index.html` is built (`SERVE_FRONTEND=true` by default), so you can deploy **both frontend and backend as a single service** (Render / Railway / VPS / Docker):

- **Build Command:** `npm install && npm run build` (uses [scripts/build.mjs](scripts/build.mjs)) or `npm run build:all`
- **Start Command:** `npm start`
- **Environment Variables:** `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET`, plus optional `AI_PROVIDER` / `AI_API_KEY`.
- **Docker:** A multi-stage [Dockerfile](Dockerfile) is included at the repository root.

---

## Implementation Confirmation

This Dayframe submission is an independently verified and submitted project implementation, with all third-party libraries, external APIs, cloud infrastructure, and AI coding assistance accurately disclosed above.
