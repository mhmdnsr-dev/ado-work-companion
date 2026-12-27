# quality-phase-two

Branch: fix/server-guards · Started: 2026-12-27 · Status: in progress

## Goal

A second, deeper check of security, speed, accessibility and SEO, one pull request per area.

## Decisions (with why)

- **The proxies forward a list of requests, not everything** (`src/lib/server/ado-allowed.ts`). A token can often do more than the app needs. The mocked Azure DevOps in the end-to-end tests uses the same list, so a new call without a line there fails a test.
- **Other websites are refused by what the browser says about the request** (`sec-fetch-site`, or `origin` in older ones). No hidden form token is needed, so the ready-made pages stay ready-made.
- **`/api/` answers can't open as a page.** They can be files people uploaded to Azure DevOps.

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

- 2026-12-27: Checked, planned, and step 1 built.
