# EasyRent — AGENTS.md

Compact guide for AI coding assistants. Mirrors the actual codebase. For architecture diagrams, the full API reference, data model ER diagram, and feature walkthrough, see `README.md`.

---

## What this is

Monorepo: **two independent npm packages** with no root-level scripts or workspaces config — each is installed and run on its own.

- `backend/` — Node + Express 5 + TypeScript + PostgreSQL (raw parameterized SQL; no ORM)
- `frontend/` — Expo SDK 54 + React 19 + React Native 0.81 + TypeScript (web, iOS, Android from one codebase)

Owners list rooms/flats (photos + tenant-preference criteria); tenants search/filter, search by landmark on a map, submit requests. Owners approve/reject/schedule meetings; an approved request unlocks a mock-payment step.

---

## Layout (top-level only — see README for full tree)

```
EasyRent/
├── backend/src/
│   ├── app.ts               # middleware + routes + bootstrap (calls initDatabase on start)
│   ├── config/              # env, pg pool, initDb (schema), S3 client, nodemailer transport
│   ├── controllers/         # thin HTTP handlers (try/catch + JSON shaping)
│   ├── services/            # business logic + all SQL + the Nominatim proxy
│   ├── routes/              # express routers — barrel re-exported as default-export routers
│   ├── middleware/          # auth (JWT + ownerOnly/tenantOnly) + express-validator schemas
│   ├── models/              # TS interfaces/enums only (not active records)
│   └── utils/               # helpers + barrel
└── frontend/
    ├── App.tsx              # SafeArea → Theme → Auth → Toast → themed NavigationContainer
    ├── assets/leaflet.html  # bundled copy of Leaflet HTML for react-native-leaflet-view (committed)
    └── src/
        ├── navigation/      # auth gate + role-based tabs/stacks
        ├── screens/         # 12 screens
        ├── components/      # design system (incl. .web.tsx variants for map/picker)
        ├── context/         # AuthContext, ThemeContext, ToastContext
        ├── theme/           # colors.ts + tokens.ts
        ├── constants/       # static location suggestions
        ├── services/api.ts  # axios instance + typed service objects
        └── types/           # shared TS types + navigation param lists
```

---

## Commands

Run from inside the relevant package — there is **no root-level `package.json` with workspace scripts**.

### `cd backend`
| Command | What it does |
|---|---|
| `npm run dev` | `ts-node-dev` hot reload; runs `initDatabase()` on boot (Postgres must be reachable) |
| `npm run build` | `tsc` → `dist/` (`outDir: "./dist"`, target ES2020, module commonjs) |
| `npm start` | runs compiled `dist/app.js` |
| `npm run lint` | `eslint src/**/*.ts` |

### `cd frontend`
| Command | What it does |
|---|---|
| `npm start` / `npx expo start` | Expo dev server (press `w` for web; scan QR with Expo Go on phone) |
| `npm run android` / `npm run ios` / `npm run web` | platform targets |
| `npm run lint` | `eslint .` |

---

## Hard things an agent will likely miss

- **There is no test suite.** Neither package has a test runner or `npm test` script. Don't add one without being asked.
- **Backend fails fast on missing `JWT_SECRET`.** `config/index.ts` throws at import time if it's absent, so the server won't start with an empty secret. Every env var flows through the single `config` object — never reach for `process.env` elsewhere in `backend/src`.
- **`API_URL`** is read from `process.env.EXPO_PUBLIC_API_URL` in `frontend/src/services/api.ts`, with `http://192.168.1.4:5000` as the in-source fallback. Override without editing source: copy `frontend/.env.example` to `frontend/.env`, set `EXPO_PUBLIC_API_URL=http://<your-LAN-IP>:5000`, then `cd frontend && npx expo start -c` and reload the app on the phone. `localhost` won't reach the host machine from a physical device. **Phone still hitting the old IP after you changed `.env`?** Expo Go caches the JS bundle — swipe Expo Go up to fully dismiss it, then reopen and rescan the QR code. Metro also caches; always restart with `-c` after changing the URL.
- **Cleartext HTTP is explicitly enabled** in `frontend/app.json` (`android.usesCleartextTraffic` + iOS `NSAllowsArbitraryLoads`). Important caveat: **Expo Go's own AndroidManifest ignores the project's `app.json`** — that config only lands in the native manifest when you run `npx expo run:android` (prebuild + dev client) or do an EAS build. Until you switch off Expo Go, "Network Error" on the phone usually means the OS is silently dropping cleartext requests to your LAN IP. Run `npx expo run:android` to build a real dev client that picks up the manifest config.
- **Leaflet HTML asset is committed** at `frontend/assets/leaflet.html` and loaded by `Asset.fromModule(require('../../assets/leaflet.html'))` in the native map components. If you wipe the assets folder, copy it back from `node_modules/react-native-leaflet-view/android/src/main/assets/leaflet.html` (a tracked file in `.gitignore` for build outputs, but `leaflet.html` is not git-ignored here).

### Database — schema is code, no migration files

`backend/src/config/initDb.ts` runs on every backend start. It issues `CREATE TABLE IF NOT EXISTS` for every table AND `ALTER TABLE ... ADD COLUMN IF NOT EXISTS` migrations for columns added after the initial schema (e.g. `properties.title/description/rent/...`, `properties.location_point`, and the `user_preferences` role-specific fields). There are no separate migration files — edit `initDb.ts` to extend the schema.

Postgres-only features in active use: `gen_random_uuid()` PKs, `JSONB` (`properties.location`, `rooms.expected_tenant`, `flats.tenant_expectations` — queried with `->>`), `TEXT[]` (`properties.pics`), and **PostGIS** (`properties.location_point GEOGRAPHY(Point, 4326)` with a GIST index). The `/properties/nearby` query uses `ST_DWithin` + `ST_Distance`. **Properties with NULL `location_point` are invisible to nearby search** regardless of radius.

### Import conventions (verify before adding new exports)

Each folder has a barrel `index.ts`. Actual import patterns observed in this codebase:

- **`middleware`** — always imported via the barrel from route files: `from '../middleware'` → `{ authMiddleware, ownerOnly, tenantOnly, ... }`.
- **`models`** — always imported via the barrel: `from '../models'` → `{ UserCreateInput, UserRole, ... }`.
- **`services`** — controllers import from the **individual** service files (`from '../services/authService'`), NOT the services barrel. The barrel exists but isn't the convention.
- **`controllers`** — most route files import as flat named exports from the individual file (e.g. `from '../controllers/authController'` → `{ registerUser, loginUser }`). `routes/location.ts` is the only file that uses the namespace pattern (`locationController.search`); either form works because the controllers barrel does `export * as`.
- **`routes`** — imported as default-export routers from the barrel: `from '../routes'` → `{ authRoutes, propertyRoutes, ... }`.
- **`utils`** — barrel exists; no in-tree importers yet.

### Auth & access control

`middleware/auth.ts` exposes `authMiddleware` (verifies JWT, populates `req.user` as `AuthRequest`) plus `ownerOnly` / `tenantOnly`. Controllers type their request as `AuthRequest` and read the authenticated user via `req.user!.id`.

**Ownership is enforced in SQL on every mutating endpoint**, not just by role — e.g. `WHERE id = $1 AND owner_id = $2` for properties/rooms/flats, and for requests via a sub-select over `properties.owner_id`. This closes IDOR gaps; mirror it when adding endpoints.

### Cross-cutting side effects on the request lifecycle

`services/requestService.ts` writes the request row, **inserts an in-app notification**, **and sends an email** (nodemailer, `config/email.ts`) inline within the same function. When touching request create/update/approve/reject/schedule/payment, keep those three effects together. (`/health`, `/locations/*` are not authenticated-but-may-have-side-effects; only request lifecycle has this tri-effect pattern.)

### S3 placeholder tolerance

`services/propertyService.ts:isS3Configured` returns `false` if any `S3_*` env var is missing or contains a placeholder token (`your_`, `changeme`, `change-me`, `replace-me`, `example`). When false, `signPics()` returns empty `pic_urls` so listing endpoints don't crash on a bad AWS region, and `app.ts` logs a startup warning. Listings still work; images render as `EmptyState` placeholders. **S3 is optional at startup** — the backend boots without AWS credentials.

### Frontend keyboard handling

`ScreenContainer scroll` wraps content in `KeyboardAvoidingView` (iOS only — `behavior="padding"` + `keyboardVerticalOffset={90}`) and a `ScrollView` with `keyboardShouldPersistTaps="handled"`. There are **no global keyboard listeners** by design. Screens that need a focused input kept above the keyboard pass a `scrollRef` prop and call `UIManager.measureLayout(inputRef, scrollRef, …)` on focus (then `scrollTo({y: y - 140})` after a ~150 ms debounce). Canonical reference: `AddPropertyScreen.tsx`.

### Add Property address auto-fill

`AddPropertyScreen` reverse-geocodes the map pin and fills the four address fields only on the **first** coordinate change (gated by a `useRef` flag, `autoFilledOnce`). Subsequent map taps/pin drags do not overwrite user edits. A small "Use map location" button next to the address header manually re-triggers the reverse geocode. Submit validation only requires `city`.

Below the District field, a `Locate on map` outline button (disabled until `city` is filled, full-width, shows `loading` + "Locating…" while in flight) explicitly forward-geocodes the joined address. Street is optional; the query is `{street, area, city, district}` joined as a comma-separated string with empties filtered out. Nominatim is called with `limit=5`; a single result auto-places the marker, multiple results render an inline picker below the button (tap one to set the marker; small close icon dismisses). If the combined query yields zero results, the handler retries with `city` alone before giving up — only fires `toast.info("No matching location found — check the address fields or drop a pin.")` when both queries fail. API errors use the existing `toast.error`. The screen bumps `suppressReverseGeocodeKey` whenever it sets coordinates programmatically, so `PropertyLocationPicker`'s reverse-geocode effect skips its next call (loop prevention). User typing in any address field still flips `userEditedAddressRef` so the picker side's auto-fill stops overwriting characters. Submit validation requires only `city`, so the property can be saved with an empty street.

### Map components are platform-split

Each map component has a `.web.tsx` variant and a default native variant; screens never branch on `Platform.OS`:

- `NearbyMap.web.tsx` renders Leaflet directly in the DOM with rich HTML popups (image, rent, distance, View Details via inline `onclick`). `NearbyMap.tsx` (native) uses `react-native-leaflet-view` inside a WebView and shows a bottom-sheet preview on marker tap (the library can't render rich popup content).
- `PropertyLocationPicker.web.tsx` has a draggable marker and uses the backend `/locations/reverse` proxy. The native picker has **no draggable marker** (the library doesn't expose drag events); current location + reverse geocoding go through `expo-location`.

`scripts/api.ts` bundles both Nominatim forward and reverse geocoding through the backend proxy (`services/locationService.ts`), which sets a valid `User-Agent` per the OSM usage policy, **throttles to 1 req/s**, and in-memory-caches results for 1 hour. Required — Nominatim returns 403 without an identifying UA.

### Auth gating & state

Navigation gating (`navigation/AppNavigator.tsx`) reads `token` from `AsyncStorage` on mount via `useState`/`useEffect` and branches: auth stack vs `OwnerTabs`/`TenantTabs`. `AuthContext` exposes `signIn`/`signOut` (the axios response interceptor calls `signOut` on any `401`). No global store — re-renders rely on `AsyncStorage` being written before navigation runs.

---

## Conventions for AI assistants

### Adding new API surface

Touch all four layers consistently:

1. Service function (raw SQL in `services/*Service.ts`).
2. Controller function calling the service (try/catch + `res.status(400).json({ error })` mapping).
3. Route in `routes/*.ts` with the right middleware (`authMiddleware`, `ownerOnly`/`tenantOnly`, `*Validation`, `validate`).
4. Frontend method on the corresponding service object in `services/api.ts` (`propertyService.x`, `requestService.x`, etc.). Never call axios directly from screens.

### Editing rules

- **No comments** unless the code genuinely needs them — mimic existing style.
- Keep controllers free of SQL; keep services free of `req`/`res` (services take plain args and return/throw).
- Backend uses **default exports for routers** and **named exports** for controllers/services/middleware functions. Frontend uses named exports everywhere.
- New files added under `controllers/`, `services/`, `routes/`, `middleware/`, `models/`, `config/`, or `utils/` → also add them to that folder's barrel `index.ts`.
- Read env vars only from `config/index.ts`; never use bare `process.env` in `backend/src`.
- Add `owner_id = $N` (or an equivalent ownership join/sub-select) to every mutating SQL statement — role middleware alone is not sufficient.
- Frontend components read design tokens via `useTheme()` from `context/ThemeContext`; don't read `theme/` colors directly.
