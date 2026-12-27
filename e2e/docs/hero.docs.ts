/** The picture at the top of the README, made from the other screenshots. */
import { readFileSync, writeFileSync } from 'node:fs';

import { test } from '@playwright/test';

const OUT = 'docs/screenshots';
const HOME = 'public/noprecache/home';

test('hero', async ({ page }) => {
  const image = (name: string) =>
    `data:image/png;base64,${readFileSync(`${OUT}/${name}.png`).toString('base64')}`;
  await page.setViewportSize({ width: 1600, height: 860 });
  await page.setContent(`<style>
      body { margin: 0; height: 860px; overflow: hidden; background: #1f3dff;
        display: flex; justify-content: center; gap: 56px; }
      img { width: 370px; height: 801px; border-radius: 44px; border: 10px solid #101223;
        box-shadow: 0 30px 60px rgb(0 0 40 / 0.35); }
      img:nth-child(odd) { margin-top: 110px; } img:nth-child(even) { margin-top: 30px; }
    </style>${['task-light', 'my-work-light', 'board-dark']
      .map((name) => `<img src="${image(name)}">`)
      .join('')}`);
  writeFileSync(`${OUT}/hero.png`, await page.screenshot());
});

/** Small copies for the home page. The browser makes them, so no package is needed. */
test('home page pictures', async ({ page }) => {
  for (const name of ['my-work', 'timesheet', 'inbox', 'board'])
    for (const theme of ['light', 'dark']) {
      const png = readFileSync(`${OUT}/${name}-${theme}.png`).toString('base64');
      const webp = await page.evaluate(async (data) => {
        const image = new Image();
        image.src = `data:image/png;base64,${data}`;
        await image.decode();
        const canvas = document.createElement('canvas');
        canvas.width = 560;
        canvas.height = Math.round((560 * image.height) / image.width);
        const context = canvas.getContext('2d')!;
        context.imageSmoothingQuality = 'high';
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        return canvas.toDataURL('image/webp', 0.82).split(',')[1]!;
      }, png);
      writeFileSync(`${HOME}/${name}-${theme}.webp`, Buffer.from(webp, 'base64'));
    }
});
