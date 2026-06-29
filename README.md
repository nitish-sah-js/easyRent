# EasyRent — Property Rental Platform

A full-stack property rental application. **Owners** list rooms/flats with photos and tenant-preference criteria; **tenants** set their own profile, search/filter listings, view details, and submit rental requests. Owners approve/reject/schedule meetings, and a mock-payment step "reveals the landmark." A preference-based recommendation engine matches tenants to suitable listings.

The app is a monorepo with an Express + PostgreSQL backend and an Expo (React Native) frontend that runs on **web, iOS, and Android** from one codebase.

---

## Table of Contents
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Repository Layout](#repository-layout)
- [Architecture](#architecture)
- [Data Model](#data-model)
- [API Reference](#api-reference)
- [Recommendation Engine](#recommendation-engine)
- [Image Uploads & Signed URLs](#image-uploads--signed-urls)
- [Frontend Design System](#frontend-design-system)
- [Environment Variables](#environment-variables)
- [Getting Started](#getting-started)
- [Security Notes](#security-notes)
- [Known Limitations / Roadmap](#known-limitations--roadmap)

---

## Features

### Authentication & roles
- Register as **owner** or **tenant**; JWT-based login.
- bcrypt password hashing, role-based route protection (`ownerOnly` / `tenantOnly`).
- The frontend keeps auth in a context; an axios interceptor signs the user out automatically on a `401`.

### Tenant
- **Profile / preferences**: own gender, household type (individual/family), marital status, desired property type, budget, and either roommate count (room) or headcount — male adults / female adults / children (flat).
- **Search** by city, area, and property type, with **autocomplete** on city/area (static suggestions for now).
- **Nearby / Landmark search**: type any place name (autocompleted via the backend Nominatim proxy) to see a map with a marker, plus all listings within a 5 km radius (PostGIS `ST_DWithin`). Results ranked by distance, with rich popups on web or a bottom-sheet preview on mobile.
- **Property detail** with photo gallery, rent, and the listing's expected-tenant criteria.
- **Request to rent**; track request status; **mock payment** to reveal the landmark once approved.

### Owner
- **Dashboard** of own listings with photo thumbnails; add / edit / delete.
- **Add/Edit Property** in one form: location, type, photos, rent, counts, and per-type tenant preferences (gender / household / marital / capacity).
- **Incoming requests** with tenant info; approve, reject, or schedule a meeting (with email + in-app notification to the tenant).

### Cross-cutting
- **Recommendations** matching tenant preferences against listing criteria.
- **Notifications** (in-app rows + email via SMTP) on request lifecycle events.
- **Light / dark theme** that follows the OS (with manual override), non-blocking **toasts**, and a shared component library.

---

## Tech Stack

| Layer | Technology |
|------|------------|
| Frontend | Expo SDK 54, React 19, React Native 0.81, TypeScript, React Navigation 7 |
| Backend | Node.js, Express 5, TypeScript 6 |
| Database | PostgreSQL (`pg`, raw parameterized SQL — no ORM) + PostGIS for spatial search |
| Auth | JWT (`jsonwebtoken`), `bcryptjs` |
| Object storage | S3-compatible (**Supabase Storage**) via AWS SDK v3 + presigned URLs |
| Email | NodeMailer (SMTP) |
| Maps / geocoding | **OpenStreetMap** tiles + **Nominatim** (proxied through the backend for the OSM-required `User-Agent`) |
| Validation | `express-validator` |
| Icons / images | `@expo/vector-icons` (Ionicons), `expo-image-picker` |

---

## Repository Layout

```
easyRent/
├── backend/
│   ├── src/
│   │   ├── app.ts              # Express entry: middleware, routes, error handler, server bootstrap
│   │   ├── config/             # env config, pg pool, DB init/migrations, S3 client, email transport
│   │   ├── controllers/        # HTTP handlers (thin) — parse req, call service, shape response
│   │   ├── services/           # business logic + all SQL + the Nominatim proxy (locationService.ts)
│   │   ├── routes/             # endpoint → controller wiring + middleware
│   │   ├── middleware/         # auth (JWT + role guards), express-validator schemas
│   │   ├── models/             # TypeScript interfaces/enums (not active records)
│   │   └── utils/              # helpers (id generation, etc.)
│   ├── package.json
│   └── tsconfig.json
└── frontend/
    ├── App.tsx                 # provider tree + themed NavigationContainer
    ├── assets/                 # static assets (e.g. leaflet.html bundled for react-native-leaflet-view)
    └── src/
        ├── navigation/         # auth gate, role-based tabs + stacks, tab icons
        ├── screens/            # 12 screens (auth, search, dashboard, detail, requests, nearby, etc.)
        ├── components/         # design-system + map components: Button, Card, Input, OptionGroup, Badge, Thumbnail, IconButton, EmptyState, ScreenContainer, NominatimSearchBar, NearbyMap (+ .web variant), NearbyPropertyCard, PropertyLocationPicker (+ .web variant)
        ├── context/            # AuthContext, ThemeContext, ToastContext
        ├── theme/              # tokens (spacing/radius/type/shadow) + light/dark colors
        ├── constants/          # static location suggestions
        ├── services/           # axios client + typed API methods (authService, propertyService, requestService, recommendationService, notificationService, locationService)
        └── types/              # shared TS types + navigation param lists
```

---

## Architecture

### System overview

```mermaid
flowchart LR
    subgraph Client["Frontend — Expo (web / iOS / Android)"]
        UI["Screens + design-system components"]
        CTX["Contexts: Auth · Theme · Toast"]
        API["axios client<br/>(JWT interceptor)"]
        UI --- CTX
        UI --> API
    end

    subgraph Server["Backend — Express + TypeScript"]
        R["routes"] --> C["controllers"] --> S["services"]
        MW["middleware<br/>auth + role + validation"] -.guards.-> R
    end

    DB[("PostgreSQL")]
    S3["S3-compatible storage<br/>(Supabase) — presigned URLs"]
    MAIL["SMTP (NodeMailer)"]

    API -->|"HTTPS / JSON<br/>Bearer JWT"| R
    S --> DB
    S -->|"upload keys · sign reads"| S3
    S -->|"notify on request events"| MAIL
```

The flow: the app talks to one Express API over JSON; every request carries a JWT that middleware verifies before role guards and validators run. Controllers stay thin and delegate to services, which own all SQL and side effects (storage, email).

### Backend — layered

```
routes/ → controllers/ → services/ → config/database.ts (pg Pool)
```

- **routes** map HTTP paths to controllers and stack middleware (auth, role, validation). Mounted in `app.ts` under `/auth`, `/properties`, `/requests`, `/recommendations`, `/notifications`, `/locations` (+ `GET /health`).
- **controllers** are thin: read `req.user`/`req.body`/`req.params`, call a service, return JSON. They own try/catch and map thrown errors to `400 { error }` (services throw plain `Error`).
- **services** hold all logic and **all DB access** as raw parameterized SQL against a shared `pool`. No ORM.
- **models** are interfaces only.
- Each folder has a barrel `index.ts`.

**Auth & access control** (`middleware/auth.ts`): `authMiddleware` verifies the JWT and populates `req.user`; `ownerOnly` / `tenantOnly` guard by role. Beyond role checks, mutating queries are **ownership-scoped in SQL** (e.g. `WHERE id = $1 AND owner_id = $2`, or for requests via a sub-select over `properties.owner_id`) — so a valid token for one user cannot modify another user's resources.

**Database bootstrap** (`config/initDb.ts`): on startup the server runs `CREATE TABLE IF NOT EXISTS` for every table plus `ALTER TABLE ... ADD COLUMN IF NOT EXISTS` migrations for newer preference columns. There are no separate migration files.

**Config** (`config/index.ts`): all env access is centralized into one exported `config` object; the server **fails fast** if `JWT_SECRET` is missing.

### Frontend — Expo / React Native

- **Providers** (`App.tsx`): `SafeAreaProvider → ThemeProvider → AuthProvider → ToastProvider → NavigationContainer(themed) + StatusBar`.
- **Navigation** (`navigation/AppNavigator.tsx`): renders the **auth stack** vs the **main app** based on the token in `AuthContext`. The main app branches by `user.role` into owner vs tenant bottom-tab navigators (with Ionicons tab icons), plus stack screens for detail / add-edit / schedule.
- **State/contexts**: `AuthContext` (token + user, persisted in AsyncStorage, exposes `signIn`/`signOut`); `ThemeContext` (light/dark tokens, OS-following with persisted override, derives the navigation theme); `ToastContext` (`useToast().success/error/info`).
- **API** (`services/api.ts`): a single axios instance with a request interceptor that attaches the JWT and a response interceptor that triggers `signOut` on `401`. Typed service objects: `authService`, `propertyService`, `requestService`, `recommendationService`, `notificationService`.

---

## Data Model

PostgreSQL. UUID primary keys (`gen_random_uuid()`), `JSONB` for nested objects, `TEXT[]` for image keys, cascading deletes.

```mermaid
erDiagram
    USERS ||--o| USER_PREFERENCES : has
    USERS ||--o{ PROPERTIES : owns
    USERS ||--o{ RENTAL_REQUESTS : "requests (tenant)"
    USERS ||--o{ NOTIFICATIONS : receives
    PROPERTIES ||--o{ ROOMS : "described by"
    PROPERTIES ||--o{ FLATS : "described by"
    PROPERTIES ||--o{ RENTAL_REQUESTS : "target of"

    USERS {
        uuid id PK
        string email UK
        string role "owner | tenant"
    }
    USER_PREFERENCES {
        uuid user_id FK
        string preference "room | flat | any"
        jsonb headcount "adults/children, roommates, budget"
    }
    PROPERTIES {
        uuid id PK
        uuid owner_id FK
        jsonb location
        text_array pics "object keys"
        string type "room | flat"
    }
    ROOMS {
        uuid id PK
        uuid property_id FK
        numeric rent_price
        jsonb expected_tenant
    }
    FLATS {
        uuid id PK
        uuid property_id FK
        numeric rent_price
        jsonb tenant_expectations
    }
    RENTAL_REQUESTS {
        uuid id PK
        uuid property_id FK
        uuid tenant_id FK
        string status
        bool payment_completed
    }
    NOTIFICATIONS {
        uuid id PK
        uuid user_id FK
        bool is_read
    }
```

**users** — `id, email (unique), name, password (bcrypt), role ('owner'|'tenant'), timestamps`

**properties** — `id, owner_id → users, location JSONB, pics TEXT[], type ('room'|'flat'), no_of_rooms, no_of_flats, room_desc_id, flat_desc_id, location_point GEOGRAPHY(Point, 4326), timestamps`
- `location` = `{ landmark, area, city, district }`
- `pics` stores **object keys** (signed into URLs on read — see [Image Uploads](#image-uploads--signed-urls)).
- `location_point` is a PostGIS geography populated from the picker's lat/lng; it's the column `/properties/nearby` filters against with `ST_DWithin`. Properties with NULL `location_point` (e.g. created before the picker was added) are invisible to nearby search.

**rooms** — `id, property_id → properties, size, rent_price, expected_tenant JSONB, timestamps`
- `expected_tenant` = `{ gender: male|female|any, household: individual|family|any, marital_status: bachelor|married|any, max_roommates }`

**flats** — `id, property_id → properties, rent_price, no_of_rooms, bathrooms, kitchens, tenant_expectations JSONB, timestamps`
- `tenant_expectations` = `{ type: individual|family|any, marital_status: bachelor|married|any, max_flatmates }`

**user_preferences** — one row per user (unique `user_id`):
`gender, household_type, marital_status, roommates, budget, preference ('room'|'flat'|'any'), male_adults, female_adults, children`
- Owners use gender/household_type/marital_status as **filter criteria** ("X only / any"); tenants use the full set to describe themselves and what they want.

**rental_requests** — `id, property_id, tenant_id, status ('pending'|'approved'|'rejected'|'meeting_scheduled'), payment_completed, meeting_time, timestamps`

**notifications** — `id, user_id, title, message, is_read, created_at`

---

## API Reference

Base URL: `http://<host>:5000`. JSON in/out. Protected routes require `Authorization: Bearer <token>`.
Auth column: 🔓 public · 🔐 any logged-in user · 👤 owner only · 🧍 tenant only.

### Auth — `/auth`
| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/register` | 🔓 | Register (`email, name, password, role`) |
| POST | `/login` | 🔓 | Login → `{ token, user }` |
| GET | `/profile` | 🔐 | Current user |
| PUT | `/preferences` | 🔐 | Upsert preferences (partial, COALESCE) |
| GET | `/preferences` | 🔐 | Get preferences |

### Properties — `/properties`
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/search` | 🔓 | Filter by `city, area, type, minRent, maxRent, minRooms, …`; results include signed `pic_urls` |
| GET | `/nearby` | 🔐 | Spatial search (`latitude, longitude, radius` in m, default 5 km). Uses PostGIS `ST_DWithin` + `ST_Distance` for ranking; results include a `distance` (m) field. Requires `authMiddleware`. |
| GET | `/:id` | 🔓 | Property + `description` (its rooms/flats) + `pic_urls` |
| POST | `/` | 👤 | Create property (validated) |
| POST | `/upload` | 👤 | Upload base64 images → `{ keys, urls }` |
| GET | `/owner/list` | 👤 | Caller's properties |
| PUT | `/:id` | 👤 | Update (ownership-scoped) |
| DELETE | `/:id` | 👤 | Delete (ownership-scoped) |
| POST | `/rooms` | 👤 | Add room detail (validated) |
| GET | `/rooms/:propertyId` | 🔐 | Rooms for a property |
| PUT | `/rooms/:id` | 👤 | Update room (ownership-scoped) |
| DELETE | `/rooms/:id` | 👤 | Delete room (ownership-scoped) |
| POST | `/flats` | 👤 | Add flat detail (validated) |
| GET | `/flats/:propertyId` | 🔐 | Flats for a property |
| PUT | `/flats/:id` | 👤 | Update flat (ownership-scoped) |
| DELETE | `/flats/:id` | 👤 | Delete flat (ownership-scoped) |

### Locations — `/locations` (Nominatim proxy)
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/search` | 🔐 | Forward geocoding — `q` (≥3 chars), `limit` (1–10); in-memory cached 1 h; throttled to 1 req/s upstream; sets a valid identifying `User-Agent` per the OSM Nominatim usage policy. |
| GET | `/reverse` | 🔐 | Reverse geocoding — `latitude, longitude`; same caching and throttling. |

### Rental Requests — `/requests`
| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/` | 🧍 | Create request (`property_id`); notifies owner |
| GET | `/owner` | 👤 | Requests on caller's properties (+ tenant info, signed `pic_urls`) |
| GET | `/tenant` | 🧍 | Caller's requests (signed `pic_urls`) |
| PUT | `/:id` | 👤 | Set status (`approved`/`rejected`/`meeting_scheduled`, optional `meeting_time`); notifies tenant |
| POST | `/:id/payment` | 🧍 | Complete mock payment (ownership-scoped to caller) |

### Recommendations — `/recommendations`
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/` | 🔐 | Listings matching the caller's saved preferences |

### Notifications — `/notifications`
| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/` | 🔐 | Create a notification |
| GET | `/` | 🔐 | List (newest first) |
| GET | `/unread` | 🔐 | Unread count |
| PUT | `/:id/read` | 🔐 | Mark one read |
| PUT | `/read-all` | 🔐 | Mark all read |

### Health
| Method | Path | Description |
|---|---|---|
| GET | `/health` | `{ status: 'ok', timestamp }` |

---

## Recommendation Engine

`services/recommendationService.ts` reads the tenant's `user_preferences` and queries listings whose owner-set criteria are compatible:

- **Rooms** (when the tenant wants `room` or `any`): `rent_price ≤ budget`, room's expected `gender` is `any` or matches, `marital_status` is `any` or matches, `max_roommates ≥` the tenant's roommates, and `household` is `any` or matches.
- **Flats** (when the tenant wants `flat` or `any`): `rent_price ≤ budget`, `type` (household) is `any` or matches, `marital_status` is `any` or matches, and `max_flatmates ≥` the tenant's total headcount (`male_adults + female_adults + children`).

Each result includes `rent_price`, `matched_type`, and signed `pic_urls`.

---

## Nearby / Landmark Search

Tenants can pick a place by name (autocompleted through the Nominatim proxy) and see every listing within a configurable radius, ranked by distance. The query is PostGIS-backed, not address-based, so a property must have a `location_point` (saved when the owner placed a pin on the map) to be discoverable.

- **Frontend** (`NearbySearchScreen.tsx` + `NominatimSearchBar` + `NearbyMap` variants): the web map uses direct Leaflet in the DOM with rich HTML popups (image, rent, bedrooms, distance, View Details button); the mobile variant uses `react-native-leaflet-view` inside a WebView and shows a bottom-sheet preview when a marker is tapped.
- **Backend** (`services/propertyService.ts:getNearbyProperties` + `controllers/propertyController.ts:nearby`): PostGIS `ST_DWithin(location_point, ST_SetSRID(ST_MakePoint(lng, lat), 4326)::geography, radius_m)` with `ST_Distance` ordering; each row is signed into `pic_urls` like every other read endpoint.
- **Nominatim usage policy** (`services/locationService.ts`): all Nominatim calls go through the backend proxy so the request carries a valid identifying `User-Agent` (required, otherwise Nominatim returns 403), throttled to 1 req/s upstream, and results are cached in memory for 1 h. The proxy exposes `GET /locations/search` (forward) and `GET /locations/reverse` — both `authMiddleware`-protected.

---

## Image Uploads & Signed URLs

The storage bucket is **private**, so the app never stores public links:

1. The owner picks photos (`expo-image-picker`, base64) and `POST /properties/upload` sends them to the backend.
2. `services/propertyService.ts` uploads each to S3-compatible storage (`config/s3.ts`, AWS SDK v3) and returns the stored **object keys** plus short-lived signed **preview URLs** (`{ keys, urls }`).
3. The frontend saves the **keys** on the property (`pics TEXT[]`).
4. On every read (`getById`, `search`, owner list, requests, recommendations), the backend signs each key into a **24h presigned GET URL** and returns them as `pic_urls`; the UI renders those. Keys never expire; the display URLs do and are regenerated per request.

This works with AWS S3 too — set `S3_ENDPOINT`/`S3_PUBLIC_URL` only for S3-compatible providers like Supabase.

---

## Frontend Design System

- **Theme tokens** in `src/theme/` (spacing, radius, typography, shadow) and `lightColors`/`darkColors` (indigo accent). Components read them via `useTheme()`, so dark mode is a live toggle (Profile → Appearance: System / Light / Dark).
- **Shared components** (`src/components/`): `ScreenContainer` (with optional `scrollRef` prop so screens can programmatically scroll a focused `TextInput` above the keyboard via `UIManager.measureLayout`), `Button` (primary/outline/success/danger/ghost), `Card`, `Input`, `DropdownPicker`, `OptionGroup`, `Badge`, `Thumbnail`, `IconButton`, `EmptyState`, `NominatimSearchBar` (debounced place autocomplete), `NearbyMap` + `NearbyMap.web.tsx`, `NearbyPropertyCard`, `PropertyLocationPicker` (+ web variant). Interactive ones use `Pressable` with web hover + pointer cursor.
- **Toasts** replace blocking alerts for success/error feedback; destructive confirmations (delete, mock payment) remain native dialogs.
- **Map components**: `PropertyLocationPicker` (owner create/edit) and `NearbyMap` (tenant search) each have a `.web.tsx` (direct Leaflet in the DOM) and a default (native, `react-native-leaflet-view` in a WebView). Screens stay platform-agnostic.
- **Keyboard handling in forms**: `ScreenContainer scroll` is the keyboard-aware container (`KeyboardAvoidingView` on iOS + `ScrollView` with `keyboardShouldPersistTaps="handled"`). It deliberately registers **no global keyboard listeners**; the Add-Property screen passes its own `scrollRef` and uses `UIManager.measureLayout` at focus time to scroll the focused field above the keyboard smoothly. Add-Property's reverse-geocoded address also fills only on the **first** coordinate change (`autoFilledOnce` ref) — manual edits are never overwritten.

---

## Environment Variables

Create `backend/.env`:

```env
PORT=5000
DATABASE_URL=postgres://user:pass@host:5432/dbname
JWT_SECRET=replace-me                 # REQUIRED — server refuses to start without it
JWT_EXPIRES_IN=7d

# S3-compatible object storage (example: Supabase Storage)
AWS_ACCESS_KEY_ID=...
AWS_SECRET_ACCESS_KEY=...
S3_BUCKET=EasyRent
S3_REGION=ap-northeast-1
S3_ENDPOINT=https://<project>.storage.supabase.co/storage/v1/s3   # omit for real AWS S3
S3_PUBLIC_URL=                          # optional override for the public base URL

# Email (SMTP). If host/user are empty, emails are logged to the console instead of sent.
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_USER=you@example.com
SMTP_PASS=...
```

**Frontend**: the API base URL is set in `frontend/src/services/api.ts` as `API_URL`. Use `http://localhost:5000` for web/simulator, or your machine's **LAN IP** (e.g. `http://192.168.1.32:5000`) when testing on a physical device via Expo Go.

---

## Getting Started

**Prerequisites:** Node 18+, a PostgreSQL database, an S3-compatible bucket (AWS S3 or Supabase Storage), and optionally an SMTP server. For mobile testing, the Expo Go app.

### Backend
```bash
cd backend
npm install
# create .env (see above)
npm run dev        # ts-node-dev with hot reload (runs DB init on boot)
# or: npm run build && npm start   # compile to dist/ and run
```
Other scripts: `npm run lint`.

### Frontend
```bash
cd frontend
npm install
npx expo start        # press w (web), or scan the QR with Expo Go (same Wi-Fi)
```
Other scripts: `npm run web`, `npm run android`, `npm run ios`, `npm run lint`.

> Notes: this Expo project uses an `.npmrc` with `legacy-peer-deps=true` (Expo's recommended setting). The bucket must be reachable and credentials/region correct for image upload + display to work.

---

## Security Notes
- Passwords hashed with bcrypt; JWT auth on protected routes; server fails fast on a missing `JWT_SECRET`.
- **Ownership is enforced in SQL** on every mutating endpoint (properties, rooms, flats, requests, payment) — not just by role — closing IDOR gaps.
- Input validation via `express-validator` on create routes, with separate optional-field schemas for partial updates.
- Private object storage with time-limited signed URLs; images are never exposed publicly.
- `helmet` + permissive `cors` are enabled; tighten CORS origins for production.

## Known Limitations / Roadmap
- City/area dropdowns still use **static** data (`constants/locations.ts`); the components are decoupled so swapping in a dynamic list is a one-file change. (The new nearby-search place autocomplete already uses the live Nominatim proxy via `/locations/search`.)
- `pics` are stored as keys; orphaned objects from removed photos are not garbage-collected.
- S3 is **optional at startup**: the server only logs a startup warning if `isS3Configured()` (which also treats `your_*` / `changeme` / `replace-me` placeholders as "not configured"). When S3 isn't configured, `getSignedDownloadUrl` is skipped and `pic_urls` come back as empty strings — the listing endpoints still work, photos just render as `EmptyState` placeholders.
- No automated test suite yet.
