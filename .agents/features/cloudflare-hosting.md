# cloudflare-hosting

Branch: feat/cloudflare-hosting · Started: 2026-12-23 · Status: in progress

## Goal

Run the app on Cloudflare Workers next to Vercel, from the same `main` branch. Vercel stays primary; retiring it is a separate decision.

## Decisions (with why)

- Both hosts run in parallel on a free `workers.dev` address, deployed from Git with Workers Builds (user, 2026-12-23).
- OpenNext, not vinext: vinext replaces the build with Vite, and `@ducanh2912/next-pwa` needs webpack.
- Next.js 16.5.3 ships first in its own PR, because the adapter needs `>=16.5.2` and the upgrade should be revertible alone.
- `TRUSTED_IP_HEADER` is set only in `wrangler.jsonc`. On Vercel a caller could fake `cf-connecting-ip` and dodge the rate limiter.
- `keep_names: false` in `wrangler.jsonc`: without it the inline next-themes script throws `__name is not defined`.
- `_headers` is excluded from the PWA precache: Cloudflare returns 404 for it, which aborted the service worker install.
- No `deploy` script: a local build copies `.env.local` values into the Worker bundle.
- No R2 cache or Images binding: every page is static, and brand images are small.

## Open questions

- Does real traffic stay within the free plan's 10 ms CPU per request? Only measurable once deployed.
- A new address means users must reinstall the PWA and re-enter their PAT, so decide the final address before moving anyone.

## Progress log

- 2026-12-23: Upgraded Next.js, added the adapter, and fixed the two runtime bugs above. Not deployed yet.

## Verification evidence

- `npm run verify` checks pass (65 unit tests).
- e2e: 40/40 under `next start` and 40/40 against `cf:preview`. E2e blocks service workers and does not check console errors, so it missed both runtime bugs; check those separately.
- Workers preview: PAT cookie save, read and reset work with a dummy value; the ADO proxy reaches Azure DevOps (401 for the dummy PAT); the offline page loads with the network off.
- 360px, light and dark: Help, Settings and Offline have no console errors or horizontal overflow.
- Lighthouse mobile on the preview: Accessibility 1.0 and Best Practices 1.0 for Help and Settings.
- Worker upload size: about 2 MiB gzipped.
