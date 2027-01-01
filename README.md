# Sweety – Blood Glucose Tracker

Sweety is a small full-stack web app for diabetes patients to record up to 4 blood glucose readings per day and view daily/monthly reports.

Built as a fresher-level MERN-style assignment using **React + Vite + TypeScript** (frontend), **Node.js + Express + TypeScript** (backend), **PostgreSQL (Neon-compatible) + Prisma** (database).

## Features Implemented

### Required
- **Auth:** register, login, logout, current-user session (`/auth/me`) with bcrypt-hashed passwords and HTTP-only JWT cookie.
- **Ownership:** users can only access their own readings/reports.
- **Glucose readings CRUD:** create, list, update, delete.
- **Validation (server + client):**
  - value required
  - integer value between **40 and 600** mg/dL
  - only one reading per slot per day
  - max 4 readings per day
  - date cannot be in the future
  - real calendar date validation
- **4 fixed slots:** Morning (fasting), After breakfast, After lunch, After dinner.
- **Reports:**
  - **Daily** (selected date) + lists individual readings in chronological slot order
  - **Month-to-date** (1st of selected month to selected date)
  - **Monthly** (entire previous calendar month)
  - each report shows highest, lowest, average (1 decimal), count
  - friendly empty state when no readings exist

### Bonus (implemented)
- **Pagination** on `GET /api/v1/readings` (`page`, `limit`).
- **Charts** (Recharts): daily-average glucose trend for month-to-date and previous-month reports (missing dates shown as gaps, not zeros).

## Tech Stack

- **Frontend:** React, Vite, TypeScript, Tailwind CSS v4, Shadcn UI, TanStack Query, Axios, React Hook Form, Zod, Recharts
- **Backend:** Node.js, Express, TypeScript, Prisma 7, PostgreSQL, Zod, bcrypt, JWT, cookie-parser
- **Database:** PostgreSQL (Neon)

## Project Structure

```text
.
├── client/                 # React + Vite frontend
├── server/                 # Express + Prisma backend
│   ├── prisma/             # Prisma schema, migrations, seed
│   ├── src/
│   └── tests/              # Vitest unit tests
├── .gitignore
└── README.md
```

## Prerequisites

- Node.js (LTS recommended)
- pnpm
- A PostgreSQL database (Neon or local PostgreSQL)

## 1) Install

Install server dependencies:

```bash
cd server
pnpm install
```

Install client dependencies:

```bash
cd ../client
pnpm install
```

## 2) Environment Setup

Create `server/.env` from the example:

```bash
cd server
cp .env.example .env
```

`server/.env.example` variables:

```env
# Server
PORT=8000
NODE_ENV=development

# Application timezone used for "today"/future-date validation (IANA timezone name)
# Default assumption: Asia/Kolkata (patient's calendar date context). Documented in README.
APP_TIMEZONE=Asia/Kolkata

# CORS (frontend origin)
CORS_ORIGIN=http://localhost:5173

# Auth (JWT stored in HTTP-only cookie)
# Use a long, random secret in real environments.
JWT_SECRET=

# PostgreSQL connection string (works with Neon and standard PostgreSQL)
# Prefer a DIRECT (non-pooled) connection for Prisma migrations.
# Example (Neon direct): postgresql://USER:PASSWORD@HOST/neondb?sslmode=require
# Example (local): postgresql://USER:PASSWORD@localhost:5432/sweety
DATABASE_URL=

# Optional: isolated shadow database for `prisma migrate dev` only.
# Use a SEPARATE, disposable Neon branch/database (never production).
# Prefer a DIRECT (non-pooled) connection string.
SHADOW_DATABASE_URL=
```

Set at least:
- `DATABASE_URL`
- `JWT_SECRET` (long random string)

For local frontend dev, keep `CORS_ORIGIN=http://localhost:5173`.

## 3) Database Setup (Prisma)

Run migrations (from `server/`):

```bash
cd server
pnpm prisma migrate deploy
```

For local schema development (when changing schema), use:

```bash
pnpm prisma migrate dev
```

Generate Prisma client (if needed):

```bash
pnpm prisma generate
```

## 4) Seed Demo Data

Creates a demo user and sample readings (idempotent for the demo user's readings).

```bash
cd server
pnpm run seed
```

Demo credentials (created by seed):
- Email: `demo@sweety.app`
- Password: `DemoPass123`

## 5) Run the App

### Start backend (server)

```bash
cd server
pnpm run dev
```

Backend runs on `http://localhost:8000` (default).

### Start frontend (client)

```bash
cd client
pnpm run dev -- --host
```

Frontend runs on `http://localhost:5173`.

The Vite dev server proxies `/api` to `http://localhost:8000`, and the frontend uses cookie-based auth (`withCredentials`).

## 6) Tests

Server unit tests (Vitest):

```bash
cd server
pnpm run test
```

Type checks/build:

```bash
cd server
pnpm run typecheck
pnpm run build

cd ../client
pnpm run build
```

## API Overview (v1)

Base URL: `/api/v1`

### Auth
- `POST /auth/register` – register
- `POST /auth/login` – login (sets HTTP-only cookie)
- `POST /auth/logout` – logout (clears cookie)
- `GET /auth/me` – current authenticated user

### Readings (auth required)
- `POST /readings` – create reading
- `GET /readings?page=1&limit=20&from=YYYY-MM-DD&to=YYYY-MM-DD` – list readings (paginated)
- `GET /readings/:id` – get one reading
- `PATCH /readings/:id` – update reading
- `DELETE /readings/:id` – delete reading

### Reports (auth required)
- `GET /reports/daily?date=YYYY-MM-DD`
- `GET /reports/month-to-date?date=YYYY-MM-DD`
- `GET /reports/monthly?date=YYYY-MM-DD`

**Report notes:**
- Daily range = selected date
- Month-to-date = first day of selected month through selected date
- Monthly = entire previous calendar month
- Month-to-date/monthly responses include `trend[]` (`date`, `average`, `count`) for charting (bonus)

## Screenshots / Demo

> Add your screenshots to `docs/screenshots/` (or update the paths below) and include a short 2–3 minute screen recording in your submission email/repo.

### Auth (Register / Login)

![Register](docs/screenshots/register.png)
![Login](docs/screenshots/login.png)

### Dashboard (Today’s summary + slot readings)

![Dashboard](docs/screenshots/dashboard.png)

### Readings (CRUD, filters, pagination)

![Readings list](docs/screenshots/readings.png)
![Add/Edit reading](docs/screenshots/reading-form.png)

### Reports (Daily / Month-to-date / Monthly + charts)

![Reports summary](docs/screenshots/reports.png)
![Glucose trend chart](docs/screenshots/reports-chart.png)

### Validation / Empty states (optional)

![Validation error](docs/screenshots/validation.png)
![Empty state](docs/screenshots/empty-state.png)

## Notes (Assumptions & Decisions)

- **Timezone assumption:** "today" / future-date validation uses `APP_TIMEZONE` (default `Asia/Kolkata`) because the patient’s calendar day matters for “cannot be in the future”.
- **Dates:** API uses `YYYY-MM-DD`. Dates are stored as PostgreSQL `DATE` and handled as UTC date-only values in the backend to avoid timezone drift.
- **Auth:** JWT is stored in an HTTP-only cookie (`sweety_access_token`), not localStorage. Frontend restores session via `GET /auth/me`.
- **Validation:** enforced both on frontend (UX) and backend (source of truth) with Zod.
- **Ownership/security:** reading/report queries are scoped by authenticated `userId`; no `userId` is accepted from client payloads.
- **Reports:** backend calculates summary stats (highest/lowest/average/count). Average is rounded to 1 decimal.
- **Charts (bonus):** frontend uses backend-provided daily trend data and fills missing calendar dates with `null` for visualization gaps (no fake zeros).

## What I’d Improve With More Time

- Add more backend integration/API tests (auth, readings CRUD, report edge cases) and frontend tests with React Testing Library for the reading form.
- Add remaining bonus features: **doctor role** (doctor account can view reports for assigned patients), **Redis caching** for report results (invalidate on reading changes), and **BullMQ background jobs** (e.g., daily reminder/log for users with fewer than 4 readings).
- Add Docker Compose for one-command local setup (PostgreSQL + app).
- Improve accessibility (screen-reader audit), add E2E smoke tests (Playwright), and polish deployment/observability (request IDs, production config).
