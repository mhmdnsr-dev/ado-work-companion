# quality-phase

Branch: fix/site-address-and-packages · Started: 2026-12-27 · Status: in progress

## Goal

Check and improve security, SEO, performance and accessibility, one pull request per area, measured before and after.

## Decisions (with why)

- **The site address lives in `open-next.config.ts`.** The live site named the deleted Vercel address in its canonical links, sitemap and link previews, from an old value in Cloudflare's build settings. In the repository it can be reviewed, and it wins over that setting.
- **`overrides` in `package.json`** hold packages that `next-pwa` and OpenNext keep on versions with known problems. They run at build time only. Remove one when its parent moves on.

## Plan

1. Site address and packages.
2. Security: scripts without `unsafe-eval`, and without `unsafe-inline` if the static pages allow it.
3. Speed: the first screen on a slow phone.
4. SEO: `/` sends visitors to Settings, so search engines find little there.
5. Accessibility: screen reader names and order, and keyboard only, beyond what axe sees.

## Baseline (live, 2026-12-27, before)

360x800, 1.6 Mbit/s, 150 ms, processor 4 times slower, no saved connection, middle of 3 runs:

| Page        | First and largest paint | Layout shift | Scripts |
| ----------- | ----------------------- | ------------ | ------- |
| `/`         | 4.2 s                   | 0            | 408 KB  |
| `/settings` | 3.7 s                   | 0            | 395 KB  |
| `/help`     | 1.7 s                   | 0            | 400 KB  |

## Progress log

- 2026-12-27: Step 1 built.

## Verification evidence

- `npm audit`: 27 warnings before (2 critical, 7 high), 0 after.
- Clean `npm ci` and `opennextjs-cloudflare build` in a separate checkout, with `NEXT_PUBLIC_SITE_URL=https://old.example` set: the old address is in no file, and the running Worker gives the live one in canonical links, `robots.txt` and the sitemap.
- 304 unit tests, 192 end-to-end tests.
