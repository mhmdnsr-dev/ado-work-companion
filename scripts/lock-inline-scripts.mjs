/**
 * Runs after `next build`. Lets each page run its own inline scripts and no
 * other: their SHA-256 hashes go into a Content-Security-Policy tag in the page.
 * The header can't do it, because it is the same for all pages and written
 * before the build. Browsers apply both, so the stricter one counts.
 * This works because every page is static. Next.js' nonces would render each
 * page again for every visit.
 */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const APP = '.next/server/app';
/** The Cloudflare build takes its pages from this copy, which Next.js makes first. */
const COPY = '.next/standalone/.next/server/app';
/** Scripts the browser runs. Data, like JSON-LD, has another type. */
const INLINE = /<script(?![^>]*\ssrc=)([^>]*)>([\s\S]*?)<\/script>/g;
const TYPE = /\stype="([^"]*)"/;
const CHARSET = /<meta charSet="utf-8"\/>/i;
const MARK = 'http-equiv="Content-Security-Policy"';

const pagesIn = (folder) =>
  readdirSync(folder, { recursive: true })
    .filter((name) => name.endsWith('.html'))
    .map((name) => join(folder, name));

const pages = pagesIn(APP);
const copies = existsSync(COPY) ? pagesIn(COPY) : [];
for (const file of [...pages, ...copies]) {
  const html = readFileSync(file, 'utf8');
  if (html.includes(MARK)) continue;
  const hashes = new Set();
  for (const [, attributes, code] of html.matchAll(INLINE)) {
    const type = TYPE.exec(attributes)?.[1];
    if (type && type !== 'module' && type !== 'text/javascript') continue;
    hashes.add(`'sha256-${createHash('sha256').update(code).digest('base64')}'`);
  }
  const place = CHARSET.exec(html) ?? /<head[^>]*>/.exec(html);
  if (!place) throw new Error(`${file} has no head to put its script rules in.`);
  const at = place.index + place[0].length;
  const tag = `<meta ${MARK} content="script-src 'self' ${[...hashes].join(' ')}"/>`;
  writeFileSync(file, html.slice(0, at) + tag + html.slice(at));
}
if (pages.length === 0) throw new Error(`No pages found in ${APP}.`);
if (copies.length > 0 && copies.length !== pages.length)
  throw new Error(`${COPY} has ${copies.length} pages, not ${pages.length}.`);
console.log(
  `Locked the inline scripts of ${pages.length} pages and ${copies.length} copies.`,
);
