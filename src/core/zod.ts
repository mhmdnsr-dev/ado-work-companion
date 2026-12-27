import { config, z } from 'zod';

// Zod is a little faster when it may create code from text, and tests for that.
// The browser's security rules forbid it and would report each test.
config({ jitless: true });

export { z };
