# Angular + Next.js + MongoDB Auth Template

A reusable, all-in-one authentication template for multiple web apps, so you
never build auth from scratch again. Plain, simple UI (Tailwind CSS) that is
easy to restyle per app. No component library.

- **Frontend:** Angular (standalone components, routing, reactive forms) + Tailwind CSS v4
- **Backend:** Next.js (TypeScript, App Router route handlers, API-only) + Mongoose
- **Database:** MongoDB
- **Auth:** email + password, 6-digit email OTP (verify email + password reset),
  short-lived access JWT + rotating refresh token, both in httpOnly cookies

## Quick start

Prerequisites: Node 20+ (built with Node 24), MongoDB (local, Docker, or Atlas).

```bash
# 1. Install everything
npm run install:all

# 2. Configure the backend
cp backend/.env.example backend/.env
#    Edit backend/.env: set MONGODB_URI and long random JWT secrets
#    (generate one with: openssl rand -hex 32)

# 3. Start MongoDB (pick one)
docker compose up -d          # local Mongo via Docker, OR
#    use a local mongod, OR paste a MongoDB Atlas connection string
#    into MONGODB_URI in backend/.env

# 4. Run backend (terminal 1) — http://localhost:3000
npm run dev:backend

# 5. Run frontend (terminal 2) — http://localhost:4200
npm run dev:frontend
```

Open http://localhost:4200, register, and enter the OTP.

**Dev OTP fallback:** if `SMTP_HOST` is empty and `NODE_ENV` is not
`production`, the OTP is printed in the **backend terminal** like
`[DEV OTP] email=you@example.com purpose=verify-email code=123456`.
The OTP is never returned in an API response. Configure SMTP for real email.

## Environment variables (`backend/.env`)

| Variable | Required | Default | Notes |
|---|---|---|---|
| `MONGODB_URI` | yes | — | e.g. `mongodb://localhost:27017/my_app_auth` or an Atlas URI |
| `JWT_ACCESS_SECRET` | yes | — | long random secret |
| `JWT_RESET_SECRET` | no | falls back to access secret | separate secret recommended |
| `APP_NAME` | no | `My App` | used in emails |
| `FRONTEND_URL` | no | `http://localhost:4200` | exact CORS origin (no trailing slash) |
| `ACCESS_TOKEN_TTL_SECONDS` | no | `900` (15 min) | |
| `REFRESH_TOKEN_TTL_DAYS` | no | `30` | |
| `COOKIE_SAME_SITE` | no | `lax` | use `none` for cross-domain production |
| `COOKIE_SECURE` | no | `false` dev / `true` prod | must be `true` with `SameSite=none` (HTTPS) |
| `SMTP_HOST/PORT/SECURE/USER/PASS/FROM` | for real email | — | any SMTP provider |

Frontend API URL: `frontend/src/environments/environment.ts` (`apiUrl`,
default `http://localhost:3000/api`).

## Auth flow

```text
Register ──> OTP emailed ──> /otp (verify-email) ──> logged in ──> /home
Login ─────────────────────────────────────────────> logged in ──> /home
Forgot password ──> OTP emailed ──> /otp (password-reset)
                ──> /reset-password ──> login with new password
Access token expires (15 min) ──> Angular interceptor calls /refresh once
                ──> rotating refresh token issues a new pair ──> retry request
Logout ──> refresh token revoked in DB + cookies cleared
```

Pages: `/register`, `/login`, `/forgot-password`, `/otp?email=…&purpose=verify-email|password-reset`,
`/reset-password`, protected `/home`. `/` redirects to `/home` (guard sends
logged-out users to `/login`).

## API

All responses are JSON. Errors: `{ "message": string, "code"?: string, "errors"?: { field: string[] } }`.

| Method | Endpoint | Body | Notes |
|---|---|---|---|
| POST | `/api/auth/register` | `{ name, email, password }` | sends verify-email OTP |
| POST | `/api/auth/login` | `{ email, password }` | sets auth cookies; 403 `EMAIL_NOT_VERIFIED` if unverified |
| POST | `/api/auth/logout` | — | revokes refresh token, clears cookies |
| POST | `/api/auth/refresh` | — (cookie) | rotates refresh token |
| GET | `/api/auth/me` | — (cookie or Bearer) | current user |
| POST | `/api/auth/otp/verify` | `{ email, code, purpose }` | verify-email logs you in; password-reset sets a 10-min reset cookie |
| POST | `/api/auth/otp/resend` | `{ email, purpose }` | 60s cooldown (429) |
| POST | `/api/auth/forgot-password` | `{ email }` | always a generic response (enumeration-safe) |
| POST | `/api/auth/reset-password` | `{ password }` | needs the reset cookie; revokes all sessions |

Security details: passwords bcrypt-hashed (cost 12), min 8 chars; OTPs
hashed at rest, 10-minute expiry, max 5 attempts, 60s resend cooldown,
purpose-scoped, single use; refresh tokens hashed (SHA-256) in DB, rotated
on every refresh, revoked on logout/password reset; input validated with
zod; CORS is exact-origin with credentials (never `*`).

## Project structure

```text
frontend/                  Angular + Tailwind
  src/environments/        apiUrl + appName per app
  src/styles.css           Tailwind theme colours + shared form classes
  src/app/core/auth/       auth service, guard, interceptor, models
  src/app/pages/           register, login, forgot-password, otp,
                           reset-password, home
backend/                   Next.js API-only
  src/lib/                 db, env, tokens, otp, mailer, cors,
                           validation, errors, auth-service
  src/models/              User, Otp, RefreshToken (Mongoose)
  src/app/api/auth/        thin route handlers calling the services
docker-compose.yml         local MongoDB
```

## Architecture

Layered architecture with separation of concerns: each layer has one job,
and requests flow in one direction — route handlers → services → models.

```
backend/src/
  app/api/auth/   thin route handlers — parse + validate input (zod),
                  call a service, shape the JSON response. No business
                  rules here.
  lib/            services + cross-cutting helpers, one responsibility
                  each: auth-service (register/login/OTP/reset rules),
                  tokens (JWT + refresh rotation), otp, mailer,
                  validation, errors, cors, db, env
  models/         Mongoose models only: User, Otp, RefreshToken

frontend/src/app/
  core/auth/      auth service (single place that talks to the API),
                  route guard, HTTP interceptor (refresh-on-401), models
  pages/          one standalone component per page; pages never call
                  the API directly — everything goes through AuthService
```

That layering is what makes the template reusable: business rules live in
`auth-service` and the `lib/` helpers, so swapping the email provider,
password policy, or token lifetimes touches one file each instead of every
route. Per-app differences are configuration, not code — `backend/.env`
plus `frontend/src/environments/` (`apiUrl`, `appName`) — and the UI is
DRY by design: shared form classes (`.btn-primary`, `.form-input`,
`.auth-card`) and the Tailwind `@theme` block in `styles.css` restyle every
page at once. One known gap: there is no built-in IP rate limiting on the
auth endpoints (OTP attempt limits and cooldowns are built in) — add it at
your host/proxy before going live, as noted in the security checklist.

## Customize per app

1. **Rename:** `APP_NAME` in `backend/.env`, `appName` in
   `frontend/src/environments/environment.ts`, `<title>` in
   `frontend/src/index.html`.
2. **Colours / theme:** edit the `@theme` block in
   `frontend/src/styles.css` (`--color-primary`, `--color-primary-hover`,
   `--color-danger`, `--color-success`). Shared button/input/card styles
   live right below it in `@layer components` (`.btn-primary`, `.form-input`,
   `.auth-card`, …) — restyle once, every page updates. Use Tailwind
   utilities directly in templates for anything app-specific.
3. **Add user fields:** extend `backend/src/models/User.ts`, the zod schemas
   in `backend/src/lib/validation.ts`, `publicUser()`, and the frontend
   `User` model + forms.
4. **Password policy:** `passwordSchema` in `backend/src/lib/validation.ts`.
5. **Email provider:** swap the transport in `backend/src/lib/mailer.ts`
   (Resend/SES/etc.) — nothing else changes.
6. **Roles:** `role` is `user | admin` on the user; check it in your own
   route handlers / Angular guard as needed.

## Deployment notes

- **Frontend:** `npm run build:frontend`, host the static output
  (`frontend/dist/frontend/browser`) on any static host / CDN. Set
  `apiUrl` to your backend URL before building. Add SPA fallback routing
  (all routes → `index.html`) on your host. For Vercel, `vercel.json` at the
  repo root (and `frontend/vercel.json` if the Vercel Root Directory is set
  to `frontend`) already sets the correct output directory and SPA rewrite —
  without it Vercel serves `dist/frontend`, which has no `index.html` at the
  top level, and every page returns 404.
- **Backend:** `npm run build:backend`, deploy to Vercel or any Node host.
  Set all env vars there; never commit `.env`.
- **Cookies/CORS in production:** set `FRONTEND_URL` to the exact frontend
  origin. If frontend and backend are on **different domains**, set
  `COOKIE_SAME_SITE=none` and `COOKIE_SECURE=true` (HTTPS required on both).
  Same domain/subdomains can keep `lax`. Behind a proxy, make sure HTTPS is
  terminated correctly so Secure cookies are accepted.
- **MongoDB:** Atlas free tier works well; allowlist your backend's IPs and
  use a strong database password.

## Security checklist before going live

- [ ] Real, long, unique `JWT_ACCESS_SECRET` / `JWT_RESET_SECRET`
- [ ] HTTPS everywhere; `COOKIE_SECURE=true`
- [ ] Real SMTP configured (OTP console fallback is dev-only)
- [ ] `FRONTEND_URL` set to the exact production origin
- [ ] MongoDB credentials strong, network access restricted
- [ ] Consider rate limiting on `/login`, `/register`, `/otp/*` at your
      host/proxy (OTP attempts + cooldown are built in; IP rate limiting is not)
- [ ] Backups for the users collection

## Scripts (root)

```bash
npm run install:all     # install frontend + backend deps
npm run dev:backend     # Next.js API on :3000
npm run dev:frontend    # Angular on :4200
npm run build           # production builds for both
```

## License

MIT — see [LICENSE](LICENSE).
