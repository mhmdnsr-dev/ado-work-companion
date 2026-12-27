import { config } from 'zod/mini';

/**
 * Zod's small version: the usual `z.string().min(1)` style pulls all of Zod,
 * with every language, into each page. Use it as `import * as z from '../zod'`,
 * so only the parts in use are kept. It has no built-in messages, so anything
 * a person can see needs its own.
 */
export * from 'zod/mini';

// Zod is a little faster when it may create code from text, and tests for that.
// The browser's security rules forbid it and would report each test.
config({ jitless: true });
