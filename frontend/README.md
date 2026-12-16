# Frontend (`frontend/`)

React + Vite single-page application for Dayframe.

## Folder Map
- `src/api/` — HTTP fetch client and endpoint wrappers (`auth`, `task`, `category`, `ai`)
- `src/components/` — Reusable UI building blocks grouped by domain (`auth/`, `common/`, `dashboard/`, `layout/`, `tasks/`)
- `src/context/` — Global React Context providers (`AuthContext`, `ThemeContext`, `ToastContext`)
- `src/hooks/` — Reusable custom React hooks (`useDashboardData`, `useDebounce`)
- `src/pages/` — Top-level route views (`LoginPage`, `RegisterPage`, `DashboardPage`, `NotFoundPage`)
- `src/styles/` — Design tokens (`tokens.css`) and responsive styles (`global.css`)
- `src/utils/` — Pure date and task display helpers
- `src/tests/` — Vitest + React Testing Library specs

## Scripts
- `npm run dev` — Start Vite dev server on `http://localhost:5173` (proxies `/api` to `http://localhost:5000`)
- `npm run build` — Build production bundle into `dist/`
- `npm test` — Run frontend component tests
