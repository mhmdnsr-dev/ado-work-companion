# dev-sign-in

Branch: feat/dev-sign-in · Started: 2026-12-26 · Status: shipped (2026-12-26, #48)

## Goal

Slice 1b of the My Work redesign: sign in on this computer from `.env.local`, so real data can be checked without pasting the token.

## Decisions (with why)

- **A separate script, `npm run dev:local`** (user chose env-based sign-in, 2026-12-26). `npm run dev` can be reached from the network, so automatic sign-in there would hand the token's access to anyone on it. `dev:local` binds to `127.0.0.1`.
- **`/api/dev/sign-in` returns 404** unless it runs in development, with the flag, for a loopback host and a same-origin request. It returns the organization and project, never the token.
- **Only an empty browser is signed in**: an existing organization or token is left alone. After Reset, a reload signs in again.
- **`cf:build` and `cf:preview` stop when `PAT_TOKEN` is set**, because a local Cloudflare build copies `.env.local` into the Worker.

## Progress log

- 2026-12-26: Built the route, the script, the client call, and the build guard.

## Verification evidence

- `npm run verify` (route tests cover production, no flag, foreign host, other website, missing values).
- `npm run test:e2e`: 41/41, including a 404 from the production build.
- Real run of `npm run dev:local`: an empty browser signed in and opened the dashboard; the cookie is HttpOnly; the server listens on 127.0.0.1 only; a foreign Host header gets 404.
