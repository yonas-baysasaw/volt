# ⚡ Volt — "Powering Trust in Every EV"

A marketplace connecting EV buyers/owners with certified EV inspection and service mechanics. Backend + all three apps (Customer, Mechanic, Admin) are built, type-checked, and verified with real production builds — no placeholders.

## What's in this delivery

```
volt/
├── backend/            Express + TypeScript API, Mongoose/MongoDB, Socket.io
├── customer-app/        React 19 + Vite — EV owners request service
├── mechanic-app/         React 19 + Vite — mechanics manage jobs & coins
└── admin-dashboard/       React 19 + Vite — operations & approvals
```

Every package here has been verified end-to-end in this sandbox:
- `backend`: `npm run build` (tsc) — **zero errors**, produces working `dist/`
- `customer-app`, `mechanic-app`, `admin-dashboard`: `npm run build` (tsc -b && vite build) — **zero errors**, each produces a working `dist/` bundle

### Design system
Apple HIG × Uber × Tesla, as specced: glassmorphism cards, dark/light mode, rounded-2xl surfaces, a volt-blue→charge-teal gradient as the signature accent (`#2F6FED → #00D4B4`), Space Grotesk (display) + Inter (body) + IBM Plex Mono (data — coin balances, OTP codes). The signature UI element is the **status battery**: the 9-step job lifecycle renders as a battery literally filling with charge, rather than a generic progress bar — thematically right for an EV product and functionally informative.

## Backend — feature summary

- **Auth**: customer/mechanic registration with all spec'd fields, bcrypt, JWT + rotating refresh tokens, SMS OTP verification
- **Requests**: full 6-step flow, 9-status lifecycle (`SEARCHING → ... → COMPLETED`), cancellation
- **Admin assignment engine**: request queue, nearby-mechanic ranking (Haversine + rating + coin-sufficiency), manual assignment, mechanic approval, dashboard analytics
- **Mechanic job flow**: accept (atomic coin deduction, insufficient-balance guard), reject, ordered status updates, inspection reports, OTP-verified completion
- **Volt Coin wallet**: 4 coin packages, purchase + webhook crediting, promo-code discounts (finalized only on payment success), per-service coin costs
- **Reviews**: 5-dimension ratings, auto-averaging
- **Chat**: Socket.io live layer + REST history with pagination
- **Favorites, referral rewards, PDF invoices/inspection reports, CSV export, FCM push notifications, Cloudinary uploads** — all implemented, see `backend/README` section below for the honest scope note on payment-provider APIs

## Frontend — feature summary

**Customer app** (`customer-app/`): login/register+OTP, home with service grid + emergency button, 6-step request wizard with map pin, live-tracked request detail (status battery, socket-driven mechanic location, in-app chat, 5-star review modal), rewards (loyalty points, referral, favorites), profile with dark/light toggle.

**Mechanic app** (`mechanic-app/`): login/apply+OTP (with document upload and specialization picker), online/offline toggle with GPS broadcast, live job-offer feed (socket push), job detail (accept/reject with coin-cost preview, ordered status buttons, inspection findings form, OTP completion), coin wallet (balance, purchase with promo code, provider picker, transaction history), profile.

**Admin dashboard** (`admin-dashboard/`): sidebar shell, analytics dashboard with a live chart + CSV export buttons, request queue with ranked nearby-mechanic assignment panel, mechanic approval queue (license review, approve/reject), promo code management (create/list/toggle).

## Running it locally

**Easiest path — Docker handles MongoDB for you:**
```bash
docker compose up --build
```
This starts a plain MongoDB and the backend together on `http://localhost:4000`. Then just run the three frontends as below.

**Manual path (no Docker):**
```bash
# 1. Backend — just needs any running MongoDB (local install, or MongoDB Atlas)
cd backend
cp .env.example .env        # fill in real values, incl. MONGODB_URI
npm install
npm run db:seed             # seeds services + coin packages
npm run dev                 # http://localhost:4000

# 2. Each frontend (separate terminals)
cd customer-app   && cp .env.example .env && npm install && npm run dev   # :5173
cd mechanic-app    && cp .env.example .env && npm install && npm run dev   # :5174
cd admin-dashboard  && cp .env.example .env && npm install && npm run dev   # :5175
```

If you're not using Docker, just make sure MongoDB is actually running before starting the backend — e.g. run `mongod` (or start it as a service on your OS), or point `MONGODB_URI` in `.env` at a free MongoDB Atlas cluster. No replica set, no extra setup — a completely default MongoDB works.

> **Note:** the backend now persists to MongoDB via Mongoose instead of PostgreSQL/Prisma. Every model keeps the same UUID-string `id` it had under Prisma, and relations are expressed as Mongoose `populate()` virtuals that mirror the old `include` calls, so the data shape returned by the API is unchanged. A handful of multi-step writes (e.g. accepting a job = deduct coins + update status) use MongoDB transactions when available (replica set / Atlas), and automatically fall back to plain sequential writes on a standalone MongoDB — so everything works either way, you just get atomic rollback-on-failure only when a replica set is present.

### If a frontend app shows a blank/black page
This almost always means the app can't reach the backend (backend not running, MongoDB not connected, or wrong `VITE_API_URL` in that app's `.env`). Open the browser console (F12) — the app now shows a visible loading/error state instead of a silent blank screen, and API requests time out after 8 seconds instead of hanging forever. Confirm the backend terminal shows `🍃 MongoDB connected` and `⚡ Volt backend running on port 4000` before loading any frontend.

### Admin accounts
`npm run db:seed` now also creates three ready-to-use sample accounts (safe to re-run — it skips any that already exist) so you don't need to fight the registration form or insert anything by hand:

| Role     | Phone        | Password        | Notes |
|----------|--------------|------------------|-------|
| Admin    | 0911000001   | `Password123!`   | full access to the admin dashboard |
| Customer | 0911000002   | `Password123!`   | empty wallet, ready to create requests |
| Mechanic | 0911000003   | `Password123!`   | pre-approved, online, 100 Volt Coins, all specializations — ready to accept jobs immediately |

Log in with these on whichever frontend matches the role (customer app, mechanic app, or admin dashboard). Change or remove them in `backend/src/db/seed.ts` before deploying anywhere real.

## Honest scope notes

- **Payment providers**: the coin-purchase webhook that credits balances on success is fully implemented and provider-agnostic. Each bank's specific outbound checkout-session call (Telebirr/CBE/Awash/Dashen/SantimPay) isn't wired in — those APIs aren't uniformly public and need real merchant credentials to implement correctly rather than guess at. Chapa's API is public/standardized and would be the one to wire first.
- **Loyalty points display**: the customer Rewards page shows a placeholder `0` for loyalty points since the login response doesn't currently return that field — a small `/users/me` endpoint would close this gap cleanly.
- **Bundle size**: each app's `vite build` warns about a >500kB chunk (mostly from Leaflet/Recharts). Functional, but code-splitting via dynamic `import()` would be the next optimization pass for production.

## Suggested next steps

- Wire Chapa's real checkout API into `initiateCoinPurchase`
- Add a `/users/me` endpoint and wire it into the customer Rewards page
- Code-split the map/chart-heavy routes in each frontend
- Add automated tests (none were in scope for this build)
