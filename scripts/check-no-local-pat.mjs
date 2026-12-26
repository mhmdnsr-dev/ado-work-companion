/**
 * A local Cloudflare build copies the values in .env files into the Worker
 * bundle. Stop it when a personal access token would go along. Only the file
 * name is ever printed, never the value.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

const HAS_TOKEN = /^[ \t]*(?:export[ \t]+)?PAT_TOKEN[ \t]*=[ \t]*["']?[^\s"'#]/m;

const root = resolve(process.argv[2] ?? '.');
const found = readdirSync(root).filter(
  (name) =>
    /^\.env(?:\.|$)/.test(name) &&
    name !== '.env.example' &&
    HAS_TOKEN.test(readFileSync(join(root, name), 'utf8')),
);
if (process.env.PAT_TOKEN?.trim()) found.push('the environment');

if (found.length > 0) {
  console.error(
    `PAT_TOKEN is set in ${found.join(' and ')}. A local Cloudflare build would copy it into the Worker.\n` +
      'Deploy from Git instead, or remove PAT_TOKEN first.',
  );
  process.exit(1);
}
