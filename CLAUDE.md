# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

EasyRent is a full-stack property rental platform. **Owners** list rental properties (rooms/flats) and **tenants** search, filter, and submit rental requests that owners approve/reject/schedule. It's a monorepo with two independent npm packages: `backend/` (Node + Express + TypeScript + PostgreSQL) and `frontend/` (React Native via Expo). There is no root-level build — each package is installed and run on its own.

## Commands

All commands run from within `backend/` or `frontend/` (not the repo root).

### Backend (`cd backend`)
- `npm run dev` — start with hot reload (ts-node-dev). Runs `initDatabase()` on boot, so a reachable Postgres is required.
- `npm run build` — `tsc` compile to `dist/`
- `npm start` — run compiled `dist/app.js`
- `npm run lint` — `eslint src/**/*.ts`

### Frontend (`cd frontend`)
- `npm start` / `npx expo start` — Expo dev server
- `npm run android` / `npm run ios` / `npm run web`
- `npm run lint` — `eslint .`

There is **no test suite** in either package (no test script, no test files). Don't assume `npm test` exists.

### Environment
The backend requires a `.env` in `backend/` (see README for the full list: `DATABASE_URL`, `JWT_SECRET`, AWS S3 `AWS_*`/`S3_*`, and SMTP `SMTP_*`). All config is read once in `backend/src/config/index.ts` into a single exported `config` object — read env vars from there, never via `process.env` elsewhere.

## Backend architecture

Strict layered flow, one module per domain (auth, property, request, recommendation, notification):

```
routes/ → controllers/ → services/ → config/database.ts (pg pool)
```

- **routes/** — wire HTTP paths to controllers and stack auth middleware. Mounted in `app.ts` under `/auth`, `/properties`, `/requests`, `/recommendations`, `/notifications`.
- **controllers/** — thin: pull `req.user`/`req.body`/`req.params`, call a service, shape the JSON response. They own the try/catch and map thrown errors to `res.status(400).json({ error: e.message })`. Services throw plain `Error`; controllers translate.
- **services/** — all business logic and **all database access via raw parameterized SQL** against the shared `pool`. There is no ORM and no query builder. Models are TypeScript interfaces/enums only (`models/`), not active records.
- Every folder (`controllers`, `services`, `routes`, `models`, `middleware`, `config`, `utils`) has a barrel `index.ts`. Import from the barrel (e.g. `from '../services'`, `from '../middleware'`), and add new exports to it.

### Auth & access control
`middleware/auth.ts` defines `authMiddleware` (verifies the JWT, populates `req.user` as `AuthRequest`) plus `ownerOnly` / `tenantOnly` role guards. Protected routes compose them in the route file, e.g. `router.post('/', authMiddleware, tenantOnly, create)`. Controllers type their request as `AuthRequest` and read the authenticated user via `req.user!.id`.

### Database schema is code
There are **no migration files**. `config/initDb.ts` issues `CREATE TABLE IF NOT EXISTS` for every table on each server start. To change the schema, edit `initDb.ts` — but note `IF NOT EXISTS` means existing tables are **not** altered, so column changes require dropping the table or adding migration logic manually. Tables: `users`, `properties`, `rooms`, `flats`, `user_preferences`, `rental_requests`, `notifications`. Postgres-specific features in active use: `gen_random_uuid()` PKs, `JSONB` columns (`properties.location`, `rooms.expected_tenant`, `flats.tenant_expectations`), and `TEXT[]` (`properties.pics`). JSONB fields are queried with `->>` operators (see `recommendationService.ts`).

### Cross-cutting side effects
Request status changes are the core workflow. In `requestService.ts`, creating/updating a rental request also **inserts an in-app notification row and sends an email** (`config/email.ts`, NodeMailer) inline within the same service function. When touching the request lifecycle, keep these three effects (DB write + notification + email) together.

## Frontend architecture

Expo React Native, TypeScript. Screens in `src/screens/`, all API access centralized in `src/services/api.ts`.

- **`services/api.ts`** is the single axios instance. A request interceptor attaches the JWT from `AsyncStorage` (`token`); a response interceptor clears the token on any 401. All network calls go through the typed service objects exported here (`authService`, `propertyService`, `requestService`, etc.) — don't call axios directly from screens.
- **Navigation gating (`navigation/AppNavigator.tsx`)** is driven entirely by `AsyncStorage`. `AppNavigator` branches on the presence of `token` (auth vs. app); `MainNavigator` branches on the stored `user.role` to mount either `OwnerTabs` or `TenantTabs`. This is read once on mount via `useState`/`useEffect` — there is no global auth context/store, so after login/logout the app relies on AsyncStorage being set before navigation re-renders.
- **`API_URL` is hardcoded** to `http://localhost:5000` in `api.ts`. Change it there for device/emulator testing (a physical device cannot reach `localhost`).

## Conventions to follow

- Backend uses CommonJS-style default exports for routers and named exports for service/controller functions; mirror the existing module's style.
- New API surface = add to all four layers consistently: a service function, a controller, a route (with the right middleware), and the corresponding method in the frontend `api.ts` service object.
- Keep controllers free of SQL and services free of `req`/`res` (services take plain args and return/throw).
