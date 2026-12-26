/**
 * Makes every brand image from public/brand/icon.svg. Run after changing it:
 *   npm run brand:build
 * Uses the Chromium that Playwright installs, so there's no extra dependency.
 */
import { readFile, writeFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';

const icon = await readFile('public/brand/icon.svg', 'utf8');
const font = (await readFile('brand/atkinson-hyperlegible-next.woff2')).toString(
  'base64',
);

/** Phones round the corners themselves, so these fill the square. */
const square = icon.replace(' rx="15"', '');
/** Android may crop to a circle: keep the mark in the middle 80%. */
const maskable = square.replace(
  'id="mark"',
  'id="mark" transform="translate(32 32) scale(.88) translate(-32 -32)"',
);

const page = (body, css = '') => `<!doctype html><style>
@font-face { font-family: Atkinson; src: url(data:font/woff2;base64,${font}); font-weight: 200 800; }
* { margin: 0; box-sizing: border-box; }
body { font-family: Atkinson; }
svg { display: block; width: 100%; height: 100%; }
${css}</style>${body}`;

const browser = await chromium.launch();

async function render(html, width, height = width) {
  const tab = await browser.newPage({ viewport: { width, height } });
  await tab.setContent(html);
  await tab.evaluate(() => document.fonts.ready);
  const png = await tab.screenshot({ omitBackground: true });
  await tab.close();
  return png;
}

/** An .ico is a small index followed by the PNGs. */
function ico(images) {
  const head = Buffer.alloc(6 + 16 * images.length);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(images.length, 4);
  let offset = head.length;
  images.forEach(({ size, png }, index) => {
    const at = 6 + 16 * index;
    head.writeUInt8(size, at);
    head.writeUInt8(size, at + 1);
    head.writeUInt16LE(1, at + 4);
    head.writeUInt16LE(32, at + 6);
    head.writeUInt32LE(png.length, at + 8);
    head.writeUInt32LE(offset, at + 12);
    offset += png.length;
  });
  return Buffer.concat([head, ...images.map(({ png }) => png)]);
}

const lockup = page(
  `<main><i>${icon}</i><p>ADO Work<br>Companion</p></main>`,
  `main { display: flex; align-items: center; gap: 44px; width: 900px; height: 320px; padding: 40px; background: #fff; }
   i { width: 240px; height: 240px; }
   p { font-size: 104px; line-height: 108px; font-weight: 800; letter-spacing: -.02em; color: #101223; }`,
);

const social = page(
  `<main><i>${square}</i><div><h1>ADO Work<br>Companion</h1><p>Your Azure DevOps tasks,<br>hours and comments, on your phone.</p></div></main>`,
  `main { display: flex; align-items: center; gap: 24px; width: 1200px; height: 630px; padding-left: 40px; background: #1f3dff; color: #fff; }
   i { width: 400px; height: 400px; flex: none; }
   h1 { font-size: 108px; line-height: 108px; font-weight: 800; letter-spacing: -.02em; }
   p { margin-top: 32px; font-size: 38px; line-height: 50px; font-weight: 500; }`,
);

/** The app icon's shortcuts: white marks on the same blue, one job each in mint. */
const glyphs = {
  'log-time':
    '<circle cx="32" cy="32" r="17" stroke="#fff" /><path d="M32 23v9l6.500 4.500" stroke="#5cf2cf" />',
  'new-task': '<path d="M32 16v32M16 32h32" stroke="#fff" />',
  board:
    '<path d="M18 17v30M32 17v14" stroke="#fff" /><path d="M46 17v22" stroke="#5cf2cf" />',
  'my-work':
    '<rect x="16" y="16" width="32" height="32" rx="8" stroke="#fff" /><path d="M25 32.500l5 5 9.500-10" stroke="#5cf2cf" />',
};
const shortcut = (glyph) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none" stroke-width="5.500" stroke-linecap="round" stroke-linejoin="round"><circle cx="32" cy="32" r="32" fill="#1f3dff" />${glyph}</svg>`;

const files = {
  ...Object.fromEntries(
    Object.entries(glyphs).map(([name, glyph]) => [
      `public/icons/shortcut-${name}.png`,
      [page(shortcut(glyph)), 192],
    ]),
  ),
  'public/icons/icon-192.png': [page(icon), 192],
  'public/icons/icon-512.png': [page(icon), 512],
  'public/icons/icon-maskable-512.png': [page(maskable), 512],
  'public/icons/apple-touch-icon.png': [page(square), 180],
  'public/favicon.png': [page(icon), 32],
  'public/brand/logo-lockup.png': [lockup, 900, 320],
  'public/brand/social.png': [social, 1200, 630],
};

try {
  await Promise.all(
    Object.entries(files).map(async ([path, args]) =>
      writeFile(path, await render(...args)),
    ),
  );
  const sizes = await Promise.all(
    [16, 32, 48].map(async (size) => ({ size, png: await render(page(icon), size) })),
  );
  await writeFile('public/favicon.ico', ico(sizes));
} finally {
  await browser.close();
}
process.stdout.write(`Wrote ${Object.keys(files).length + 1} brand images.\n`);
