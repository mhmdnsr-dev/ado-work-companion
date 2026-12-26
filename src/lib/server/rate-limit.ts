import { createHash } from 'node:crypto';

import type { NextRequest } from 'next/server';

/**
 * Simple in-memory sliding window rate limiter.
 * Per-process only (same honesty as contact): ineffective across multi-instance serverless.
 */

type RateBucket = { count: number; resetAt: number };

/**
 * Prefers the header named by `TRUSTED_IP_HEADER`, for hosts that overwrite it on
 * every request (Cloudflare: `cf-connecting-ip`). Leave it unset elsewhere, because
 * callers could then send the header themselves and dodge the limiter.
 */
export function clientIpFromRequest(request: NextRequest): string {
  const trustedHeader = process.env.TRUSTED_IP_HEADER?.trim();
  if (trustedHeader) {
    const trusted = request.headers.get(trustedHeader)?.trim();
    if (trusted) return trusted;
  }

  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }
  return request.headers.get('x-real-ip')?.trim() || 'unknown';
}

export function createRateLimiter(options: { max: number; windowMs: number }): {
  isLimited: (key: string) => boolean;
} {
  const buckets = new Map<string, RateBucket>();
  let sweepAt = 0;

  return {
    isLimited(key: string): boolean {
      const now = Date.now();
      // Forget finished windows, so the map can't grow forever.
      if (now >= sweepAt) {
        for (const [id, bucket] of buckets) if (bucket.resetAt <= now) buckets.delete(id);
        sweepAt = now + options.windowMs;
      }
      const existing = buckets.get(key);
      if (!existing || existing.resetAt <= now) {
        buckets.set(key, { count: 1, resetAt: now + options.windowMs });
        return false;
      }
      if (existing.count >= options.max) {
        return true;
      }
      existing.count += 1;
      return false;
    },
  };
}

/** Contact form: 5 messages / 15 minutes per IP. */
export const contactRateLimit = createRateLimiter({
  max: 5,
  windowMs: 15 * 60 * 1000,
});

const perPerson = createRateLimiter({ max: 240, windowMs: 60 * 1000 });
const perAddress = createRateLimiter({ max: 1200, windowMs: 60 * 1000 });

/**
 * PAT-backed ADO and Analytics proxies: 240 requests a minute per signed-in
 * person, so an office behind one address doesn't share a single allowance.
 * The address limit still caps someone cycling through tokens, and requests
 * without a token count against it alone.
 */
export function isAdoProxyLimited(ip: string, pat: string | null): boolean {
  if (perAddress.isLimited(ip)) return true;
  // Hashed: the limiter's memory should never hold a usable token.
  return (
    pat !== null && perPerson.isLimited(createHash('sha256').update(pat).digest('hex'))
  );
}

/** Config cookie writes: 30 requests / 15 minutes per IP. */
export const configWriteRateLimit = createRateLimiter({
  max: 30,
  windowMs: 15 * 60 * 1000,
});
