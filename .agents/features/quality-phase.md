# quality-phase

Branch: fix/site-address-and-packages · Started: 2026-12-27 · Status: shipped (2026-12-27)

## Goal

Check and improve security, SEO, performance and accessibility, one pull request per area, measured before and after.

## Decisions (with why)

- **The site address lives in `open-next.config.ts`.** The live site named the deleted Vercel address in its canonical links, sitemap and link previews, from an old value in Cloudflare's build settings. In the repository it can be reviewed, and it wins over that setting.
- **`overrides` in `package.json`** hold packages that `next-pwa` and OpenNext keep on versions with known problems. They run at build time only. Remove one when its parent moves on.
- **Script rules are a tag in each page**, written after the build by `scripts/lock-inline-scripts.mjs` with the hashes of that page's own scripts. The header is one for all pages, and Next.js' nonces would render every page again per visit. The header keeps `unsafe-inline` as a fallback for a page without the tag.
- **Cloudflare serves the pages made at build time** (`staticAssetsIncrementalCache` and cache interception). Before, no store was set, so the Worker rendered each static page again on every visit, without the tag.
- **Zod is `zod/mini`, through `src/core/zod.ts`** (`import * as z`). The usual style pulls in all of Zod, and #139 made that worse: 60 KB more per page. It runs with `jitless`, or it tests for `eval` and the browser reports it. It has no messages of its own, so each one a person can see is written out and tested.
- **The first screen is in the HTML, and the sign-in check no longer holds it up.** Someone with a saved organization starts at once; the answer about the token comes after. If it is gone, their work leaves memory and the device, and setup opens.
- **No further splitting of scripts.** About 130 KB of a page's scripts are React and Next.js, and sheets already load when needed.
- **`/` is a real page for someone new**, with one button to setup. It used to send everyone on, so search engines found nothing. Someone who is set up still goes straight to My Work. Its pictures are the README's made-up ones, in `public/noprecache/`, so the service worker leaves them out.
- **Private pages stay out of search results by `noindex` only, not `robots.txt`.** Closed there, a search engine never reads the `noindex`, and could list the bare address. `/settings` stays private too: it is only a form, and the home page says what the app is.
- **`ui/sheet` and `ui/dialog` give the focus back themselves** (`use-return-focus.ts`). Radix does it only for its own `Trigger`, and our sheets open from ordinary buttons, so a keyboard or screen reader started again at the top of the page. When the button is gone, the focus goes to `main`.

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

## Open questions

- A real screen reader (TalkBack, VoiceOver, NVDA), Safari and Firefox are not tested.
- The large picture on `/` shows after 3.7 s on the simulated slow phone. Only new visitors load it.

## Progress log

- 2026-12-27: `robots.txt` closes only the API, and private pages no longer name the home page as their original.
- 2026-12-27: `e2e/page-size.spec.ts` limits the scripts of each page, after #139 added 60 KB unnoticed.
- 2026-12-27: Step 1 merged (#137). Step 2 merged (#139). It made pages heavier, corrected before its release (#141). Step 3 merged (#142). Step 4 merged (#144). Step 5 merged (#146). All live with #147.

## Verification evidence

- `npm audit`: 27 warnings before (2 critical, 7 high), 0 after.
- Clean `npm ci` and `opennextjs-cloudflare build` in a separate checkout, with `NEXT_PUBLIC_SITE_URL=https://old.example` set: the old address is in no file, and the running Worker gives the live one in canonical links, `robots.txt` and the sitemap.
- 304 unit tests, 192 end-to-end tests.
- Step 2, on the Cloudflare build run locally: all 11 pages and the 404 page have the tag, a script added to the page doesn't run, and 39 end-to-end tests pass. Middle time to the first byte of 12 requests: `/my-work` 11.7 to 4.4 ms, `/help` 16.1 to 5.5 ms. The gain on the live site is not measured yet.
- Step 2, on the normal build: 304 unit tests, 194 end-to-end tests.
- Scripts asked for by each page (gzip), before #139, after it, and with `zod/mini`: `/my-work` 388, 450, 371 KB; `/settings` 380, 442, 363 KB; `/help` 368, 427, 348 KB; `/sprint` 344, 406, 327 KB.
- Step 3, local, slow phone (processor 4 times slower), old to new. First visit at 1.6 Mbit/s, 150 ms: first text 2.9 to 0.9 s, ready about 3.0 s in both. Later visits at 300 ms, scripts already stored, middle of 7: first text 1.0 to 0.4 s, ready 1.02 to 0.73 s.
- After #140, live: every page has the script rules and says `x-opennext-cache: HIT`. Middle time to the first byte of 12: `/my-work` 160 to 130 ms, `/help` 191 to 112 ms.
- After #143, live, slow phone, middle of 3, before and after steps 2 and 3: first text on `/` 4.2 to 1.9 s, `/settings` 3.7 to 2.0 s, `/help` 1.7 s in both.
- Step 5, 17 screens and sheets at 360 and 1280px with the keyboard: no unnamed control, no missing ring, no skipped heading level, no sideways scroll at 320px with wide text spacing. Found and fixed: focus lost after closing any sheet, focus behind the tab bar or the selection bar, no ring in high contrast mode, form errors not tied to their field. Not tested with a real screen reader.
- After #147, live: all pages have the script rules and come ready-made, form errors are tied to their field, the focus ring shows in high contrast mode, no errors in the browser.
