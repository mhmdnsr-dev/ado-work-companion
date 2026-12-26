import { defineConfig } from '@playwright/test';

import base from './playwright.config';

/** README screenshots: `npm run docs:screenshots`. Not part of the tests. */
export default defineConfig({
  ...base,
  testDir: './e2e/docs',
  projects: [
    { ...base.projects![0]!, name: 'screens', testMatch: 'screenshots.docs.ts' },
    // The hero is made from the finished screenshots.
    {
      ...base.projects![0]!,
      name: 'hero',
      testMatch: 'hero.docs.ts',
      dependencies: ['screens'],
    },
  ],
});
