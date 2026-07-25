# Auth Frontend

Production-ready authentication client for the NestJS [`auth-backend`](../auth-backend), built with
**Next.js 16 (App Router)**, **TypeScript**, **Tailwind v4**, **shadcn/ui**, **React Hook Form + Zod**,
**Zustand** and **Axios**.

Covers the complete set of flows the backend exposes: registration with email-OTP activation, sign-in
with "Remember me", Google/GitHub SSO, OTP password recovery, silent token refresh, RBAC and
server-side route protection.

---

## How authentication works

The backend returns both tokens in the JSON body and reads the refresh token from a **POST body**. It
sets no cookies at all. That is fine for a mobile or service client, but a browser app needs two
things it cannot provide directly:

- a refresh token that JavaScript (and therefore XSS) cannot read, and
- something `middleware.ts` can see, since middleware reads **cookies only** — never in-memory state.

So this app puts a thin **BFF** (Backend-for-Frontend) in front of the token endpoints:

```
              ┌──────── in memory only, never persisted ────────┐
 browser ─────┤ accessToken ──► Authorization: Bearer ──► Nest :3000
              └────────────────────────────────────────────────┘
                 register · verify-otp · resend-otp · forgot-password
                 reset-password · me

 browser ──► POST /api/auth/{login,refresh,logout} ──► Next BFF ──► Nest :3000
         ◄── Set-Cookie: auth_rt=…; HttpOnly; SameSite=Lax; Secure(prod); Path=/
         ◄── { accessToken, user }        ← refresh token never reaches JS
```

| Concern | Where it lives | Why |
| --- | --- | --- |
| Access token | Zustand store, memory only | Dies with the tab; no `localStorage` for XSS to read |
| Refresh token | `auth_rt` httpOnly cookie on the Next origin | Unreadable by page scripts; visible to middleware |
| Roles (for gating) | `auth_roles` httpOnly cookie | Lets middleware gate `/dashboard/admin` before render |
| "Remember me" | `auth_persist` httpOnly cookie | Survives rotation, so the choice is not silently upgraded |

### Silent refresh is single-flight — and that is a correctness requirement

`auth-backend`'s `TokenService.rotate()` implements refresh-token rotation **with reuse detection**:
replaying an already-rotated token revokes the *entire session family*. Verified against the running
backend:

```
first  use of refresh token : HTTP 200
second use of same token    : HTTP 401   ← replay detected
the token issued by call #1 : HTTP 401   ← whole family revoked
```

Two concurrent refreshes would therefore sign the user out of every device. Every refresh in this app
— the 401 interceptor, the proactive expiry timer, the mount bootstrap, the visibility-change
handler — funnels through one memoised promise in [`lib/api/session.ts`](lib/api/session.ts). Ten
simultaneous 401s produce exactly **one** `/api/auth/refresh` call, and all ten replay against the new
token.

The mount bootstrap is memoised separately, because React StrictMode double-invokes effects in
development and the second pass can land after the first refresh resolved — which the backend would
read as a replay.

### Refresh happens *before* the 401

`AuthProvider` decodes the access token's `exp` and rotates 60 seconds early, so in normal use a
request never fails first. The 401 interceptor is the safety net, not the mechanism.

### OAuth tokens never touch the browser

The backend redirects to `${FRONTEND_URL}/oauth/callback?accessToken=…&refreshToken=…`. That is
handled by a **route handler**, not a page: [`app/oauth/callback/route.ts`](app/oauth/callback/route.ts)
consumes the tokens server-side, shape-validates them before any `Set-Cookie`, and 303s to a clean
`/dashboard`. Nothing lands in client JS, `Referer`, or session history. A page reading them via
`useSearchParams` would leak all three.

---

## Getting started

Both apps must run together. The backend owns **:3000**, this app owns **:3001** (which is what
`FRONTEND_URL` in the backend's `.env` points at, driving both CORS and the OAuth redirect).

```bash
# 1 ─ backend (postgres + redis must be reachable)
cd auth-backend
npm install
npm run start:dev            # → http://localhost:3000, Swagger at /docs

# 2 ─ frontend
cd auth-frontend
npm install
cp .env.example .env.local   # defaults already point at localhost:3000
npm run dev                  # → http://localhost:3001
```

| Script | Purpose |
| --- | --- |
| `npm run dev` | Dev server on :3001 |
| `npm run build` | Production build |
| `npm start` | Serve the production build on :3001 |
| `npm run lint` | ESLint (flat config) |
| `npm run typecheck` | `tsc --noEmit` |

### Environment

| Variable | Scope | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | browser | Nest origin for direct bearer calls and the SSO links |
| `API_URL` | server | Nest origin for the BFF; may be an internal hostname |
| `AUTH_COOKIE_MAX_AGE` | server | Refresh-cookie lifetime; keep in sync with `JWT_REFRESH_TTL` |
| `AUTH_COOKIE_SECURE` | server | Force the `Secure` flag; defaults to on in production |

No secret is ever exposed to the browser: JWT signing keys stay in the backend, and the frontend
holds none.

---

## Routes

| Route | Access | Notes |
| --- | --- | --- |
| `/auth/register` | guests only | Name, email, password + live strength meter |
| `/auth/verify-otp` | guests only | 6-digit code, resend countdown, `?resend=1` auto-sends |
| `/auth/login` | guests only | Remember me, forgot link, Google/GitHub |
| `/auth/forgot-password` | guests only | Generic success — never confirms an account exists |
| `/auth/reset-password` | guests only | Code + new password; revokes all sessions |
| `/dashboard` | authenticated | Live session panel with token countdown |
| `/dashboard/profile` | authenticated | Real `GET /auth/me`; sign out everywhere |
| `/dashboard/admin` | `ADMIN` | Middleware + `RoleGuard` |
| `/api/auth/{login,refresh,logout}` | — | BFF; the only code that touches the refresh token |
| `/oauth/callback` | — | Server-side SSO landing |

### Role-based UI

```tsx
<RoleGuard roles={['ADMIN', 'MANAGER']} fallback={<Locked />}>
  <TeamSettingsPanel />
</RoleGuard>
```

`requireAll` switches from *any* to *every* role.

> **`RoleGuard` and `middleware.ts` are UX guards, not security boundaries.** Roles come from a token
> the user could tamper with in their own browser; the worst outcome is that they render a panel whose
> API calls the backend's `RolesGuard` rejects. Keep privileged data behind privileged endpoints.

---

## Validation

[`lib/validations/auth.ts`](lib/validations/auth.ts) mirrors the backend's class-validator rules
exactly — email ≤ 320, full name 2–200, password 8–128 with lowercase/uppercase/digit/special, OTP
exactly 6 digits — so users get a field-level message instead of a generic 400.

**Watch out:** the backend runs `ValidationPipe({ forbidNonWhitelisted: true })`, so *any* undeclared
body key is a 400. `confirmPassword` and `rememberMe` are client-side only and are stripped in
[`lib/api/endpoints.ts`](lib/api/endpoints.ts) before the request leaves.

Backend responses are mapped to specific UX in [`lib/api/errors.ts`](lib/api/errors.ts):

| Response | UX |
| --- | --- |
| 409 register | Inline "email already registered" on the field |
| 401 `"Account not activated…"` | Toast with a **Verify now** action → OTP screen + auto-resend |
| 401 invalid credentials | Generic message — no account enumeration |
| 401 verify/reset OTP | "Invalid or expired code", OTP boxes cleared |
| 429 resend/forgot | Resend disabled with a 15-minute cooldown |

---

## Security summary

- Access token in memory only — never `localStorage` or `sessionStorage`.
- Refresh token in an httpOnly, `SameSite=Lax`, `Secure`-in-prod, path-scoped cookie.
- OAuth tokens consumed server-side; JWT shape validated before any `Set-Cookie`.
- Single-flight refresh, so rotation reuse-detection can never be tripped by our own concurrency.
- Logout revokes every server-side session, and clears cookies even if the API call fails. If the
  access token has already expired the BFF spends the refresh cookie to mint a valid one first, so
  revocation still happens rather than being silently skipped.
- `?next=` redirect targets are sanitised against open redirects.
- Security headers in [`next.config.ts`](next.config.ts): CSP, `frame-ancestors 'none'`,
  `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, `nosniff`, Permissions-Policy, HSTS.
- `/api/auth/*` responses are `no-store`.
- Cross-tab logout via `BroadcastChannel`.

CSP keeps `'unsafe-inline'` on `script-src` because Next inlines its bootstrap and flight payloads;
tightening that to a per-request nonce requires opting every route out of static rendering.

## Accessibility

Every field runs through the shadcn `Form` primitives, which wire `aria-invalid`, `aria-describedby`
and `role="alert"` live-region messages. Beyond that: the password meter is a `progressbar` with a
text label and per-rule checklist (never colour alone); the OTP group is one real input so paste,
arrow keys and `one-time-code` autofill work; countdowns sit in polite live regions; busy buttons use
`aria-busy` and keep their accessible name and tab position instead of going `disabled`; the dashboard
has a skip link and semantic landmarks; and `prefers-reduced-motion` is honoured globally.

---

## Verifying it end to end

The token plumbing below was verified against a live backend. `middleware.ts`, the BFF and the OAuth
handler are all exercisable with `curl`:

```bash
# Signed out, /dashboard redirects and preserves the destination
curl -si localhost:3001/dashboard | grep -i location
#   location: /auth/login?next=%2Fdashboard

# Sign in — refresh token comes back as a cookie, never in the body
curl -sc jar.txt -X POST localhost:3001/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"you@example.com","password":"Str0ng!Passw0rd","rememberMe":true}'
#   {"accessToken":"…","user":{…}}   ← no refreshToken

# Rotate; the cookie value changes
curl -sb jar.txt -c jar.txt -X POST localhost:3001/api/auth/refresh

# A crafted OAuth callback is rejected without setting a cookie
curl -si "localhost:3001/oauth/callback?accessToken=nope&refreshToken=evil" | grep -i location
#   location: …/auth/login?reason=oauth-failed
```

In the browser:

1. **Register → verify → sign in.** The OTP arrives by email; the resend button counts down and a
   reload cannot skip it (the deadline lives in `sessionStorage`).
2. **Sign in before verifying** — the toast offers **Verify now** and jumps to the OTP screen.
3. **Remember me off** → DevTools ▸ Application shows `auth_rt` as a *session* cookie with `HttpOnly`
   ticked. On → 7-day expiry. `localStorage` stays empty either way.
4. **Silent refresh** — set `JWT_ACCESS_TTL=90s` in the backend and sit on `/dashboard`. The countdown
   reaches ~1:00, the badge flips to *Rotating…*, the rotation counter increments, and no 401 appears
   in the network tab.
5. **Single-flight** — on `/dashboard/profile` hit **Reload** several times quickly with an expired
   token: exactly one `/api/auth/refresh`. A second would revoke the family.
6. **RBAC** — as a `USER`, `/dashboard/admin` redirects to `/dashboard?denied=…`. Promote the row
   (`UPDATE users SET roles='{ADMIN}' WHERE email=…`), sign in again, and the page plus its nested
   `RoleGuard` blocks render.
7. **Reset password** → old password rejected, and a second browser's session is revoked.
8. **Logout** → cookies cleared, other tabs sign out via `BroadcastChannel`, back-button bounces.

---

## Note on `middleware.ts`

Next.js 16 renamed this convention to `proxy.ts` and logs a deprecation warning for `middleware.ts`.
The file is kept under the conventional name; the build treats it as a proxy and it works unchanged.
To silence the warning, rename `middleware.ts` → `proxy.ts` and the exported `middleware` function →
`proxy`. Nothing else changes.
