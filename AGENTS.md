# EasyRent — AGENTS.md

This file is for AI coding assistants. It is kept in sync with the actual codebase state.

---

## Project Overview

Full-stack property rental platform. **Owners** list rooms/flats with photos and tenant-preference criteria; **tenants** set their own profile, search/filter listings, search by landmark on a map, view details, and submit rental requests. Owners approve/reject/schedule meetings, and a mock-payment step "reveals the landmark." A preference-based recommendation engine matches tenants to suitable listings.

Monorepo with two independent npm packages: `backend/` and `frontend/`.

---

## Repository Layout

```
EasyRent/
├── CLAUDE.md              # Instructions for Claude AI
├── AGENTS.md              # This file
├── backend/               # Express + TypeScript + PostgreSQL
│   ├── .env / .env.example
│   └── src/
│       ├── app.ts              # Entry: middleware, routes, error handler, server bootstrap
│       ├── config/             # index.ts (env config), database.ts (pg pool), initDb.ts (schema), email.ts (nodemailer), s3.ts
│       ├── controllers/        # Thin HTTP handlers — parse req, call service, shape response
│       │   ├── index.ts              (barrel: re-exports all controllers as namespaced modules)
│       │   ├── authController.ts
│       │   ├── propertyController.ts
│       │   ├── requestController.ts
│       │   ├── recommendationController.ts
│       │   ├── notificationController.ts
│       │   └── locationController.ts
│       ├── services/           # Business logic + all raw SQL
│       │   ├── index.ts              (barrel: re-exports all functions)
│       │   ├── authService.ts
│       │   ├── propertyService.ts
│       │   ├── roomService.ts
│       │   ├── requestService.ts
│       │   ├── recommendationService.ts
│       │   ├── notificationService.ts
│       │   └── locationService.ts     (Nominatim proxy: search + reverse, cached 1h, 1 req/s)
│       ├── routes/             # Endpoint → controller wiring + middleware
│       │   ├── index.ts              (barrel: re-exports default router exports)
│       │   ├── auth.ts
│       │   ├── property.ts
│       │   ├── request.ts
│       │   ├── recommendation.ts
│       │   ├── notification.ts
│       │   └── location.ts
│       ├── middleware/         # Auth (JWT + role guards), express-validator schemas
│       │   ├── index.ts              (barrel: re-exports all)
│       │   ├── auth.ts
│       │   └── validation.ts
│       ├── models/             # TypeScript interfaces/enums only (not active records)
│       │   ├── index.ts              (barrel: re-exports all)
│       │   ├── User.ts
│       │   ├── Property.ts
│       │   ├── Room.ts
│       │   ├── Flat.ts
│       │   ├── RentalRequest.ts
│       │   └── Notification.ts
│       └── utils/              # helpers.ts + barrel index.ts
│
└── frontend/               # Expo (React Native) + TypeScript
    ├── App.tsx                  # Provider tree + themed NavigationContainer
    ├── assets/                  # Static assets bundled with the app
    │   └── leaflet.html         # Local copy of Leaflet's HTML bundle (for react-native-leaflet-view)
    └── src/
        ├── navigation/          # Auth gate, role-based tabs + stacks
        │   ├── index.ts               (exports AppNavigator)
        │   └── AppNavigator.tsx        (auth stack vs owner/tenant tabs)
        ├── screens/             # 12 screens
        │   ├── index.ts               (barrel: re-exports all)
        │   ├── LoginScreen.tsx
        │   ├── RegisterScreen.tsx
        │   ├── TenantSearchScreen.tsx
        │   ├── NearbySearchScreen.tsx        (landmark search via Nominatim + PostGIS nearby)
        │   ├── PropertyDetailScreen.tsx
        │   ├── OwnerDashboardScreen.tsx
        │   ├── AddPropertyScreen.tsx
        │   ├── OwnerRequestsScreen.tsx
        │   ├── ScheduleMeetingScreen.tsx
        │   ├── TenantRequestsScreen.tsx
        │   ├── NotificationsScreen.tsx
        │   └── ProfileScreen.tsx
        ├── components/          # Design system components (16)
        │   ├── index.ts               (barrel: re-exports all)
        │   ├── Badge.tsx
        │   ├── Button.tsx
        │   ├── Card.tsx
        │   ├── DropdownPicker.tsx
        │   ├── EmptyState.tsx
        │   ├── IconButton.tsx
        │   ├── Input.tsx
        │   ├── NominatimSearchBar.tsx        (debounced autocomplete for places/landmarks)
        │   ├── OptionGroup.tsx
        │   ├── NearbyMap.tsx                 (native — react-native-leaflet-view)
        │   ├── NearbyMap.web.tsx             (web — Leaflet in DOM with rich popups)
        │   ├── NearbyPropertyCard.tsx
        │   ├── PropertyLocationPicker.tsx     (native — react-native-leaflet-view + expo-location)
        │   ├── PropertyLocationPicker.web.tsx  (web — Leaflet in DOM)
        │   ├── ScreenContainer.tsx
        │   └── Thumbnail.tsx
        ├── context/             # React contexts
        │   ├── AuthContext.tsx           (token + user, AsyncStorage, signIn/signOut)
        │   ├── ThemeContext.tsx          (light/dark, OS-following with override)
        │   └── ToastContext.tsx          (success/error/info toasts)
        ├── theme/               # Design tokens
        │   ├── colors.ts                (lightColors, darkColors)
        │   └── tokens.ts                 (spacing, radius, typography, shadow)
        ├── constants/           # Static data
        │   └── locations.ts              (city/area suggestions)
        ├── services/            # API layer
        │   ├── index.ts               (re-exports api.ts)
        │   └── api.ts                 (axios instance + typed service objects)
        └── types/               # Shared TS types
            └── index.ts                (interfaces + navigation param lists)
```

---

## Commands

All commands run from within `backend/` or `frontend/` (not the repo root).

### Backend (`cd backend`)
| Command | Description |
|---------|-------------|
| `npm run dev` | Start with hot reload (ts-node-dev). Runs `initDatabase()` on boot. |
| `npm run build` | `tsc` compile to `dist/` |
| `npm start` | Run compiled `dist/app.js` |
| `npm run lint` | `eslint src/**/*.ts` |

### Frontend (`cd frontend`)
| Command | Description |
|---------|-------------|
| `npm start` / `npx expo start` | Expo dev server (works in Expo Go) |
| `npm run web` | Start for web |
| `npm run android` | Start for Android (Expo Go or dev client) |
| `npm run ios` | Start for iOS |
| `npm run lint` | `eslint .` |

After installing `react-native-leaflet-view` for the first time, copy `leaflet.html` into the assets folder:
```bash
cp node_modules/react-native-leaflet-view/android/src/main/assets/leaflet.html assets/
```

There is **no test suite** in either package.

---

## Backend Architecture

### Layered flow
```
routes/ → controllers/ → services/ → config/database.ts (pg pool)
```

- **routes/** — wire HTTP paths to controllers and stack auth middleware. Mounted in `app.ts` under `/auth`, `/properties`, `/requests`, `/recommendations`, `/notifications` (+ `GET /health`).
- **controllers/** — thin: pull `req.user`/`req.body`/`req.params`, call a service, shape the JSON response. They own the try/catch and map thrown errors to `res.status(400).json({ error: e.message })`. Services throw plain `Error`; controllers translate.
- **services/** — all business logic and **all database access via raw parameterized SQL** against the shared `pool`. No ORM. No query builder.
- **models/** — TypeScript interfaces/enums only, not active records.
- Every folder (`controllers/`, `services/`, `routes/`, `models/`, `middleware/`, `config/`, `utils/`) has a barrel `index.ts`. Import from the barrel, never from individual files.

### Import conventions
- Backend: Controllers are re-exported as **namespaced modules** (e.g. `import { authController } from '../controllers'` → `authController.login()`).
- Backend: Routes are re-exported as **default-export routers** (e.g. `import { authRoutes } from '../routes'`).
- Backend: Services, middleware, models, utils are re-exported as **flat named exports** (e.g. `import { loginUser } from '../services'`).
- Frontend: All screens, components, services are re-exported from their barrel `index.ts`.

### Auth & access control
`middleware/auth.ts`:
- `authMiddleware` — verifies JWT, populates `req.user` as `AuthRequest`
- `ownerOnly` / `tenantOnly` — role guards
- Beyond role checks, **ownership is enforced in SQL** on every mutating endpoint (`WHERE id = $1 AND owner_id = $2`) — closing IDOR gaps.

### Database schema is code
`config/initDb.ts` issues `CREATE TABLE IF NOT EXISTS` for every table on each server start. To change the schema, edit `initDb.ts` — but `IF NOT EXISTS` means existing tables are not altered, so column changes require `ALTER TABLE ... ADD COLUMN IF NOT EXISTS` or manual migration logic.

**Postgres features used**: `gen_random_uuid()` PKs, `JSONB` columns (`properties.location`, `rooms.expected_tenant`, `flats.tenant_expectations`), `TEXT[]` (`properties.pics`), **PostGIS** for spatial search (`properties.location_point GEOGRAPHY(Point, 4326)` + GIST index). JSONB queried with `->>` operators. Properties with NULL `location_point` are invisible to `/properties/nearby` regardless of the query radius.

### Cross-cutting side effects
In `requestService.ts`, creating/updating a rental request also **inserts an in-app notification row and sends an email** inline. Keep these three effects (DB write + notification + email) together when touching the request lifecycle.

### S3 placeholder tolerance (`services/propertyService.ts:isS3Configured`)
`isS3Configured()` treats the following as **not configured** (returns false): missing fields, or values starting with/containing common placeholder tokens (`your_`, `changeme`, `change-me`, `replace-me`, `example`). When false: `signPics()` returns empty `pic_urls` instead of crashing on an invalid hostname (e.g. `your_bucket_region` → AWS SDK throws `Region not accepted`). The startup banner logs a warning so this doesn't happen silently. Property listings still return correctly — only images display as `EmptyState` placeholders.

### Config
All env vars are read once in `config/index.ts` into a single exported `config` object. The server **fails fast** if `JWT_SECRET` is missing. Never use `process.env` elsewhere — import `config` from `'../config'`.

---

## Database Tables (from `initDb.ts`)

| Table | Columns (key) |
|-------|--------------|
| `users` | `id UUID PK`, `email UK`, `name`, `password` (bcrypt), `role` ('owner'\|'tenant'), `created_at`, `updated_at` |
| `properties` | `id UUID PK`, `owner_id FK→users`, `location JSONB` ({landmark,area,city,district}), `pics TEXT[]`, `type` ('room'\|'flat'), `no_of_rooms`, `no_of_flats`, `room_desc_id`, `flat_desc_id`, `location_point GEOGRAPHY(Point,4326)`, timestamps |
| `rooms` | `id UUID PK`, `property_id FK→properties`, `size`, `rent_price`, `expected_tenant JSONB` ({gender,household,marital_status,max_roommates}), timestamps |
| `flats` | `id UUID PK`, `property_id FK→properties`, `rent_price`, `no_of_rooms`, `bathrooms`, `kitchens`, `tenant_expectations JSONB` ({type,marital_status,max_flatmates}), timestamps |
| `user_preferences` | `user_id UUID PK FK→users`, `gender`, `household_type`, `marital_status`, `roommates`, `budget`, `preference` ('room'\|'flat'\|'any'), `male_adults`, `female_adults`, `children` |
| `rental_requests` | `id UUID PK`, `property_id FK`, `tenant_id FK`, `status` ('pending'\|'approved'\|'rejected'\|'meeting_scheduled'), `payment_completed BOOL`, `meeting_time`, timestamps |
| `notifications` | `id UUID PK`, `user_id FK`, `title`, `message`, `is_read BOOL`, `created_at` |

---

## API Endpoints

Base URL: `http://<host>:5000`. Auth column: 🔓 public · 🔐 any user · 👤 owner only · 🧍 tenant only.

### Auth — `/auth`
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/register` | 🔓 | Register (`email, name, password, role`) |
| POST | `/login` | 🔓 | Login → `{ token, user }` |
| GET | `/profile` | 🔐 | Current user |
| PUT | `/preferences` | 🔐 | Upsert preferences (partial, COALESCE) |
| GET | `/preferences` | 🔐 | Get preferences |

### Properties — `/properties`
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/search` | 🔓 | Filter by `city, area, type, minRent, maxRent, minRooms` |
| GET | `/nearby` | 🔐 | Spatial search — `latitude, longitude, radius` (m); PostGIS `ST_DWithin` + `ST_Distance`; returns `distance` (m) per property |
| GET | `/:id` | 🔓 | Property detail + description + `pic_urls` (signed) |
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

### Rental Requests — `/requests`
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/` | 🧍 | Create request (`property_id`); notifies owner |
| GET | `/owner` | 👤 | Requests on caller's properties (+ tenant info, signed pics) |
| GET | `/tenant` | 🧍 | Caller's requests (signed pics) |
| PUT | `/:id` | 👤 | Set status (approved/rejected/meeting_scheduled); notifies tenant |
| POST | `/:id/payment` | 🧍 | Complete mock payment (ownership-scoped) |

### Recommendations — `/recommendations`
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/` | 🔐 | Listings matching caller's saved preferences |

### Notifications — `/notifications`
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/` | 🔐 | Create a notification |
| GET | `/` | 🔐 | List (newest first) |
| GET | `/unread` | 🔐 | Unread count |
| PUT | `/:id/read` | 🔐 | Mark one read |
| PUT | `/read-all` | 🔐 | Mark all read |

### Locations — `/locations` (Nominatim proxy)
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/search` | 🔐 | Forward geocoding — `q` (≥3 chars), `limit` (1–10); in-memory cached 1h, throttled to 1 req/s upstream; sets a valid User-Agent per OSM policy |
| GET | `/reverse` | 🔐 | Reverse geocoding — `latitude`, `longitude`; in-memory cached 1h, throttled |

### Health
| Method | Path | Description |
|--------|------|-------------|
| GET | `/health` | `{ status: 'ok', timestamp }` |

---

## Frontend Architecture

### Navigation gating (`navigation/AppNavigator.tsx`)
- Branches on the presence of `token` from `AuthContext` → shows auth stack (Login/Register) or main app.
- Main app branches on `user.role` → `OwnerTabs` or `TenantTabs` (bottom-tab navigators with Ionicons).
- Stack screens: PropertyDetail, AddProperty, ScheduleMeeting, NearbySearch (tenant).

### State management
- **AuthContext**: token + user persisted in `AsyncStorage` (`token`, `user.role`), exposes `signIn`/`signOut`. Navigation reads this on mount via `useState`/`useEffect` — **no global auth store**. After login/logout, the app relies on AsyncStorage being set before navigation re-renders.
- **ThemeContext**: light/dark tokens, OS-following with persisted manual override, derives the navigation theme.
- **ToastContext**: `useToast().success/error/info` — non-blocking toasts replace alerts.

### API layer (`services/api.ts`)
- Single axios instance. Request interceptor attaches JWT from `AsyncStorage` (`token`). Response interceptor triggers `signOut` on 401.
- Typed service objects: `authService`, `propertyService`, `requestService`, `recommendationService`, `notificationService`.
- `API_URL` is hardcoded to `http://192.168.1.4:5000` in `frontend/src/services/api.ts`. Use the LAN IP for physical-device testing (localhost won't reach the host machine from a phone).

### Design system (`src/components/`)
- `ScreenContainer` (with optional `scrollRef` prop for screens that need to programmatically scroll to a focused input), `Button` (primary/outline/success/danger/ghost), `Card`, `Input`, `DropdownPicker`, `OptionGroup`, `Badge`, `IconButton`, `Thumbnail`, `EmptyState`, `PropertyLocationPicker` (native + web variants), `NominatimSearchBar` (debounced place autocomplete), `NearbyMap` + `NearbyMap.web.tsx`, `NearbyPropertyCard`.
- Components read theme tokens via `useTheme()` from `src/context/ThemeContext`.

### Keyboard handling in forms
`ScreenContainer scroll` wraps the content in `KeyboardAvoidingView` (iOS only — `behavior="padding"` with `keyboardVerticalOffset={90}`) + `ScrollView` with `keyboardShouldPersistTaps="handled"`. There are **no global keyboard listeners** — the previous `scrollToEnd`/`scrollTo({y:0})` listeners were removed because they fought the system's natural keyboard avoidance. Screens that need to keep a focused input above the keyboard pass an optional `scrollRef` to `ScreenContainer` and call `UIManager.measureLayout(inputRef, scrollRef, …)` at focus time to get a live Y position, then `scrollTo({y: y - 140, animated: true})` after a 150 ms debounce (matches the keyboard show animation on most phones). See `AddPropertyScreen.tsx` for the canonical pattern.

### Add Property address auto-fill
`AddPropertyScreen` calls `onAddressChange` once via a `useRef` flag (`autoFilledOnce`) so the reverse-geocoded address fills the four address fields on the very first coordinate change only. Subsequent map taps / pin drags do **not** overwrite user edits. A small "Use map location" button next to the address header manually re-triggers reverse geocoding on demand. Submit validation only requires `city`.

### Location picker (`PropertyLocationPicker`)
Two platform-specific implementations share the same `Props` shape (`coordinates`, `onCoordinatesChange`, `onAddressChange?`, `height?`) so screens never branch on platform:
- **`PropertyLocationPicker.web.tsx`** — Direct Leaflet in the DOM. OpenStreetMap tiles, draggable marker, reverse geocoding via the backend `/locations/reverse` proxy, current location via `navigator.geolocation`.
- **`PropertyLocationPicker.tsx`** (iOS/Android) — `react-native-leaflet-view` rendering Leaflet inside a WebView. The bundled `assets/leaflet.html` is loaded at runtime via `expo-asset` + `expo-file-system`'s `File.text()` and passed as `source={{ html }}`. OSM tiles come from the `mapLayers` prop. Tap-to-place via the `onMapClicked` WebView message. **No draggable marker** — the library doesn't expose drag events. Current location and reverse geocoding go through `expo-location` (permissions via `Location.requestForegroundPermissionsAsync`, location via `Location.getCurrentPositionAsync`, reverse geocode via `Location.reverseGeocodeAsync`).

---

## Image Upload Flow (S3-compatible storage)

1. Owner picks photos (`expo-image-picker`, base64) → `POST /properties/upload`
2. Backend uploads each to S3-compatible storage (`config/s3.ts`, AWS SDK v3) → returns object **keys** + short-lived signed **preview URLs**
3. Frontend saves **keys** on the property (`pics TEXT[]`)
4. On every read (getById, search, owner list, requests, recommendations), backend signs each key into a **24h presigned GET URL** and returns them as `pic_urls`

---

## Recommendations Engine (`services/recommendationService.ts`)

Matches tenant's `user_preferences` against listing criteria:
- **Rooms**: rent ≤ budget, gender/`marital_status`/`household` compatible, `max_roommates` ≥ tenant's roommates
- **Flats**: rent ≤ budget, `type`/`marital_status` compatible, `max_flatmates` ≥ tenant's total headcount

---

## Nearby / Landmark Search (`services/propertyService.ts:getNearbyProperties`)

PostGIS spatial query using `ST_DWithin` (geography, meters) plus `ST_Distance` for ranking. Backend: `GET /properties/nearby?latitude=...&longitude=...&radius=5000` (default 5 km). Frontend: `NearbySearchScreen.tsx` combines `NominatimSearchBar` (300 ms-debounced autocomplete via our backend `/locations/search` proxy) with a Leaflet map and a `FlatList` of `NearbyPropertyCard`s. `NearbyMap` has platform variants — `NearbyMap.web.tsx` renders Leaflet in the DOM with rich HTML popups (image, rent, distance, View Details button via inline `onclick`); `NearbyMap.tsx` (iOS/Android) uses `react-native-leaflet-view` and shows a bottom-sheet overlay (`NearbySearchScreen`) when a marker is tapped, because the WebView library can't render rich popup content. **All Nominatim calls go through the backend proxy** (`services/locationService.ts`) which sets a valid identifying `User-Agent`, throttles to 1 req/s, and caches results 1h in memory — required by the OSM Nominatim usage policy.

---

## Environment Variables

Backend `.env`:
```
PORT=5000
DATABASE_URL=postgres://user:pass@host:5432/dbname
JWT_SECRET=replace-me                 # REQUIRED
JWT_EXPIRES_IN=7d
AWS_ACCESS_KEY_ID=...
AWS_SECRET_ACCESS_KEY=...
S3_BUCKET=EasyRent
S3_REGION=ap-northeast-1
S3_ENDPOINT=https://<project>.storage.supabase.co/storage/v1/s3
S3_PUBLIC_URL=
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_USER=you@example.com
SMTP_PASS=...
```

Frontend: `API_URL` in `frontend/src/services/api.ts`.

---

## Conventions for AI Assistants

### Adding new API surface
Add to **all four layers** consistently:
1. Service function in the relevant service file
2. Controller function calling the service
3. Route with the right middleware (auth, role, validation)
4. Frontend method in the corresponding `api.ts` service object

### When editing code
- Keep controllers free of SQL, services free of `req`/`res`
- Backend uses CommonJS-style default exports for **routers** and named exports for service/controller functions
- Frontend uses named exports for everything
- Import from barrel `index.ts` files, never from individual files
- Read env vars from `config/index.ts` (backend) or from context/themes (frontend)
- No test suite exists — don't assume `npm test`

### Code style
- No comments unless the code requires explanation
- Mimic existing patterns (same libraries, same style)
- Ownership is enforced in SQL, not just middleware
- Request lifecycle changes must keep DB + notification + email side effects together
