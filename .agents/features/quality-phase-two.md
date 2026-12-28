# quality-phase-two

Branch: fix/server-guards · Started: 2026-12-27 · Status: shipped (2026-12-28)

## Goal

A second, deeper check of security, speed, accessibility and SEO, one pull request per area.

## Decisions (with why)

- **The proxies forward a list of requests, not everything** (`src/lib/server/ado-allowed.ts`). A token can often do more than the app needs. The mocked Azure DevOps in the end-to-end tests uses the same list, so a new call without a line there fails a test.
- **Other websites are refused by what the browser says about the request** (`sec-fetch-site`, or `origin` in older ones). No hidden form token is needed, so the ready-made pages stay ready-made.
- **`/api/` answers can't open as a page.** They can be files people uploaded to Azure DevOps.
- **The likely team is remembered on the device for a day** (`ado.likelyTeam`). Working it out takes three rounds. An older answer still opens at once, and the new one counts from the next visit, so the team never changes while someone reads.
- **A team is trusted before the team list arrives**, so the sprint loads beside it. If the list doesn't have it, the usual choice follows.
- **Project facts (teams, types, sprints, states) have their own query keys**, outside `workItems`. Saving a task used to ask for all of them again.
- **The Inbox mark waits for the open screen** (`useSettled`), and comments are read again only for an item with a new revision. All 25 at once: a limit of 6 made the Inbox itself a second slower.
- **`/sprint` counts 339 KB instead of 291** because its code now comes with the page, not after it. The total is the same (489 KB, 491 before).
- **Sheets learn about unsaved text in a layout effect.** With an ordinary effect, Back right after typing on a busy phone closed the sheet without asking.
- **Spacing stops growing with the text on narrow screens** (`--spacing` in `globals.css`), instead of a fix per screen. At 150% text the paddings took the words' room: Sprint › Progress and Settings lost their right edge.
- **GitHub runs the full tests in three browsers**, not a smoke test: Firefox and WebKit pass nearly all of them. WebKit drops secure cookies on http, so `e2e/support/https-door.mjs` stands in front of the server for it.
- **After a crash, every way out loads the page again.** React's own retry would keep files that an update may have removed.
- **Three guides, not many**, each made at build time and linked from Help, the home page and the setup. They say what the app can't do, too: a page that only advertises helps nobody, and search engines rank it low.

## Plan

1. Security: the three limits above.
2. Speed: the Sprint board loads in 8 rounds, and My Work reads comments before it is ready.
3. Accessibility: the home page scrolls sideways with large text.
4. Safety net: tests on GitHub in three browsers, and a screen for when the app crashes.
5. SEO: public guides.

## Baseline (2026-12-27, before)

- Lighthouse, live, phone: `/` 99, `/help` 94, `/settings` 92 for speed; 100 for accessibility and best practices.
- Mocked data, 250 ms per answer, 4x slower processor: My Work ready in 1.2 s, the board in 2.5 s and 8 rounds. With 90 extra tasks My Work sends 44 requests.
- Firefox and WebKit: no confirmed app problems. Touch and copy tests need Chrome's own controls.

## Open questions

- Opening offline in Safari, and a real iPhone, are untested.

## Progress log

- 2026-12-27: Checked, planned, and step 1 built (#152).
- 2026-12-27: Step 2 built. Same measurement: the board is ready in 1.5 s and 4 rounds (2.1 s on the first visit), from 2.5 s and 8 rounds.
- 2026-12-27: Step 2 merged (#153). Step 3 built: every screen and 8 sheets checked at 150% and 200% text.
  - Before, at 360px: 200% text made the home page 483px wide and cut 163px off Sprint › Progress; 150% cut 36px off Progress and shortened the tab names. After: nothing cut or scrolling sideways at 150%, 200%, or 200% on a 320px screen.
  - At normal text size, 10 pages at 360px and 1280px are pixel for pixel the same as before.
  - `npm run verify` passes (343 unit tests), e2e 228 of 228. `e2e/large-text.spec.ts` fails on the old version.
  - Not tested: a real phone with its text size raised, and a screen reader.
  - Seen once: three pages without styles in one test run. Not seen again in 28 more runs, cause unknown.
- 2026-12-28: Step 3 merged (#154). Step 4 built: crash screen and tests on GitHub. The other browsers found one app fault: the app could stay "Offline" for 15 seconds after the connection came back, when an older check was still failing. The rest were tests that didn't wait or need Chromium.
- 2026-12-28: Step 4 merged (#156). Step 5 built: guides for creating a token, logging hours, and using Azure DevOps on a phone.
  - Checked against Microsoft's documentation that day. Tokens for "All accessible organizations" stop on 2027-01-27: the announcement gives that date, and an older release note still says 2026-12-01.
  - The home page said the token needs one permission. It needs two, as the setup screen says.
- 2026-12-28: Live (#155 for steps 1 to 3, #158 for 4 and 5). Lighthouse on the live site, phone: `/` 99, `/help` 93, `/settings` 93 and the guides 99 to 100 for speed, 100 for accessibility and best practices, and 100 for SEO except `/settings`, which asks not to be listed.
  - Still untested: a real iPhone, a screen reader, a real phone with large text, and the board's speed on a real project.
