# offline

Branch: feat/offline-read (8a), then feat/offline-queue (8b) · Started: 2026-12-27 · Status: in progress

## Goal

Open the app and read my work without a connection (8a), then change state, log hours and comment, sent later (8b).

## Decisions (with why)

- **"No answer" isn't "no token".** The app used to open setup when the token check failed. Now an organization on the device is enough to open it, and the token is checked again when the connection returns.
- **`onlineManager` is the one source of truth** (`src/lib/connectivity.ts`). The browser only knows about the network interface, so a failed request is checked against our own server, then every 15 seconds.
- **A paused query with nothing to show becomes an error**, so every screen's own error state says "You're offline" without changes to each screen.
- **Mutations use `networkMode: 'always'`.** The default would hold them and send them later without a word.
- **IndexedDB through TanStack's `hydrate`, one record per query.** No new dependency, and memory clean-up doesn't delete the saved copy.
- **Restored data is marked as out of date**, so it shows at once and loads again when there is a connection.
- **The service worker keeps the app's pages with the build's scripts** (`OFFLINE_PAGES`). Before, only pages visited in the last day opened, and never one with `?item=`.
- **Opening a task uses `history.pushState`**, not the router, which asked the server for the same page again.
- **`reloadOnOnline` is off.** It reloaded the page when the connection returned and dropped typed text.
- **My first 25 tasks are saved ahead**, two at a time and only when changed, so they open without having been opened before.

## Open questions

- iPhones may delete a web app's storage when space is short or it isn't used. The app then says it is offline and has nothing to show.

## Progress log (dated)

- 2026-12-27: 8a built.

## Verification evidence (commands run, scores, screenshots)

- `e2e/offline.spec.ts`: restart while unreachable, refresh on return, nothing saved by default, typed comment kept, deletion, and a cold start through the real service worker.
- Not done: a real phone in airplane mode, Lighthouse.
