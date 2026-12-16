# Backend (`backend/`)

Node.js + Express + MongoDB REST API for TaskFlow.

## Folder Map
- `src/config/` — Environment validation (`env.js`) and MongoDB connection (`db.js`)
- `src/models/` — Mongoose schemas & indexes (`User`, `Category`, `Task`)
- `src/validators/` — Zod validation schemas for request body, query, and params
- `src/middleware/` — JWT authentication (`auth`), validation (`validate`), and global error handling (`error`)
- `src/routes/` — Central router (`index.js`) and feature routes (`auth`, `category`, `task`, `ai`)
- `src/controllers/` — HTTP request/response handlers
- `src/services/` — Business logic and AI provider integrations (`services/ai/`)
- `src/utils/` — `AppError`, `asyncHandler`, and JWT helpers
- `tests/` — Supertest + `node --test` integration tests

## Scripts
- `npm run dev` — Run Express API with `node --watch` on `http://localhost:5000`
- `npm start` — Run Express API in standard mode
- `npm test` — Run backend API integration tests
