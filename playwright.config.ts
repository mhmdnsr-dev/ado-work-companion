import { defineConfig, devices } from '@playwright/test';

const PORT = Number(process.env.E2E_PORT ?? 3456);
const serverURL = `http://127.0.0.1:${PORT}`;

const DEVICES = {
  chromium: 'Desktop Chrome',
  firefox: 'Desktop Firefox',
  webkit: 'Desktop Safari',
} as const;
const browser = (process.env.E2E_BROWSER || 'chromium') as keyof typeof DEVICES;
// WebKit drops the app's secure cookie on http, so it goes through a small https door.
const https = browser === 'webkit';
const baseURL = https ? `https://127.0.0.1:${PORT + 1}` : serverURL;

/**
 * Chromium, unless `E2E_BROWSER` is `firefox` or `webkit` (Safari's engine).
 * Starts Next.js when no server is already running.
 * Requires ADO_SESSION_SECRET (≥32 chars); falls back to a local test secret.
 *
 * `process.env.CI` is set automatically by CI systems (e.g. GitHub Actions sets
 * `CI=true`). Locally it is unset. When truthy, Playwright runs in stricter mode:
 * forbids leftover `test.only`, retries once, uses two workers, GitHub reporter,
 * and always starts a fresh webServer (never reuses an existing one).
 */
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: process.env.CI ? 'github' : 'list',
  timeout: 60_000,
  use: {
    baseURL,
    ignoreHTTPSErrors: https,
    trace: 'on-first-retry',
    // Fail a stuck click quickly instead of using up the whole test timeout.
    actionTimeout: 15_000,
    serviceWorkers: 'block',
  },
  projects: [
    {
      name: browser,
      use: { ...devices[DEVICES[browser]] },
    },
  ],
  webServer: [
    {
      // Use production server so e2e does not fight the Next.js "one next dev" lock.
      command: `npm run build && npx next start --hostname 127.0.0.1 --port ${PORT}`,
      url: serverURL,
      reuseExistingServer: !process.env.CI,
      timeout: 300_000,
      env: {
        ...process.env,
        ADO_SESSION_SECRET:
          process.env.ADO_SESSION_SECRET?.trim() ||
          'e2e-local-ado-session-secret-32chars-min',
      },
    },
    ...(https
      ? [
          {
            command: `node e2e/support/https-door.mjs ${PORT} ${PORT + 1}`,
            port: PORT + 1,
            reuseExistingServer: !process.env.CI,
          },
        ]
      : []),
  ],
});
