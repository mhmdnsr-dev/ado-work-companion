# Configuration and hosting

Back to the [README](../README.md).

## Environment variables

| Variable                        | Purpose                                                                                                           |
| ------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `ADO_SESSION_SECRET`            | **Required always.** Encrypts the PAT cookie (AES-256-GCM). Min 32 chars. Generate with `openssl rand -base64 32` |
| `NEXT_PUBLIC_SITE_URL`          | Optional. Canonical origin for SEO (`metadataBase`, sitemap, robots). Defaults to `http://localhost:3000`         |
| `CORS_ALLOWED_ORIGIN`           | Optional. One origin or comma-separated list for credentialed CORS                                                |
| `RESEND_API_KEY` / contact vars | Optional. Help & About contact form (Resend)                                                                      |
| `TRUSTED_IP_HEADER`             | Optional. Header with the real client IP. Set only on hosts that overwrite it (Cloudflare, via `wrangler.jsonc`)  |

Copy `.env.example` → `.env.local` and set a real secret before running. There is **no development fallback** — a missing or short secret fails the same way locally and in production.

Same-origin Next.js does not need CORS. Client fetches use `credentials: 'include'`.

## Local sign-in (optional)

Put `PAT_TOKEN`, `ORGANIZATION` and `PROJECT` in `.env.local` and run `npm run dev:local`. A browser with no saved connection is then signed in for you. It listens on `127.0.0.1` only, and `npm run dev` and production ignore it. On Windows, use WSL or Git Bash.

## Cloudflare Workers

`main` deploys to **Cloudflare Workers** (<https://ado-work-companion.mhmdnsr.workers.dev>) through [OpenNext](https://opennext.js.org/cloudflare), configured in `wrangler.jsonc` and `open-next.config.ts`.

Cloudflare Workers Builds settings:

| Setting           | Value                                                                                                                                        |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Production branch | `main`                                                                                                                                       |
| Build command     | `npx opennextjs-cloudflare build`                                                                                                            |
| Deploy command    | `npx opennextjs-cloudflare deploy -- --keep-vars`                                                                                            |
| Build variable    | `NEXT_PUBLIC_SITE_URL=https://ado-work-companion.mhmdnsr.workers.dev` (inlined at build time, so the copy in `wrangler.jsonc` is not enough) |
| Runtime secrets   | `ADO_SESSION_SECRET`, and `RESEND_API_KEY` plus the contact variables for the contact form                                                   |

Add runtime secrets under the Worker's **Settings → Variables and Secrets**, not under **Build**: build variables never reach the running site. If `ADO_SESSION_SECRET` is missing at runtime, pages load but saving a token returns a 500. To set it without displaying the value (this replaces any existing secret, which signs everyone out):

```bash
openssl rand -base64 32 | npx wrangler secret put ADO_SESSION_SECRET --name ado-work-companion
```

The old Vercel address (<https://ado-work-companion.vercel.app>) only redirects here, through `vercel.json`. `/api/` is left out so sessions already open there can finish. It also serves `hosting/vercel/retired-sw.js` as `/sw.js`, which clears old installs so they reach the redirect. Once the Vercel project is deleted, delete `vercel.json`, `hosting/vercel/`, and the `VERCEL` check in `next.config.ts`.

**Deploy only from Git.** A local build copies values from `.env.local` into the Worker bundle. `cf:build` and `cf:preview` stop if `PAT_TOKEN` is set there.
