import { gzipSync } from 'node:zlib';

import { expect, test } from '@playwright/test';

/**
 * Compressed KB of scripts each page asks for before it is ready, with about
 * 10 KB to spare. One import can add 60 KB to every page without anyone seeing
 * it. When this fails, find what came along before raising a number.
 */
const LIMITS_KB = {
  '/': 340,
  '/help': 320,
  '/help/azure-devops-token': 320,
  '/my-work': 350,
  '/inbox': 315,
  '/search': 335,
  '/sprint': 350,
  '/queries': 315,
  '/settings': 335,
};

// Old browsers only: everyone else skips scripts with `noModule`.
const SCRIPT = /<script(?![^>]*\snoModule)[^>]*\ssrc="([^"]+\.js)"/gi;

for (const [path, limit] of Object.entries(LIMITS_KB))
  test(`${path} stays under ${limit} KB of scripts`, async ({ request }) => {
    const html = await (await request.get(path)).text();
    const scripts = [...new Set([...html.matchAll(SCRIPT)].map((match) => match[1]!))];
    expect(scripts.length).toBeGreaterThan(5);
    const sizes = await Promise.all(
      scripts.map(async (src) => {
        const response = await request.get(src);
        expect(response.ok()).toBe(true);
        return { src, kb: gzipSync(await response.body()).length / 1024 };
      }),
    );
    const total = Math.round(sizes.reduce((sum, { kb }) => sum + kb, 0));
    const largest = sizes
      .toSorted((a, b) => b.kb - a.kb)
      .slice(0, 5)
      .map(({ src, kb }) => `${Math.round(kb)} KB ${src}`);
    expect(total, `The largest:\n${largest.join('\n')}`).toBeLessThanOrEqual(limit);
  });
