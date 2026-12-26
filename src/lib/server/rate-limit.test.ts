import { NextRequest } from 'next/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { clientIpFromRequest, createRateLimiter, isAdoProxyLimited } from './rate-limit';

function requestWith(headers: Record<string, string>): NextRequest {
  return new NextRequest('https://example.com/api/config', { headers });
}

describe('clientIpFromRequest', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('prefers the trusted header over a caller-supplied x-forwarded-for', () => {
    vi.stubEnv('TRUSTED_IP_HEADER', 'cf-connecting-ip');
    const request = requestWith({
      'cf-connecting-ip': '203.0.113.7',
      'x-forwarded-for': '198.51.100.1, 203.0.113.7',
    });
    expect(clientIpFromRequest(request)).toBe('203.0.113.7');
  });

  it('ignores cf-connecting-ip when no trusted header is configured', () => {
    vi.stubEnv('TRUSTED_IP_HEADER', '');
    const request = requestWith({
      'cf-connecting-ip': '198.51.100.1',
      'x-forwarded-for': '203.0.113.7',
    });
    expect(clientIpFromRequest(request)).toBe('203.0.113.7');
  });

  it('falls back when the trusted header is missing', () => {
    vi.stubEnv('TRUSTED_IP_HEADER', 'cf-connecting-ip');
    expect(clientIpFromRequest(requestWith({ 'x-real-ip': '203.0.113.7' }))).toBe(
      '203.0.113.7',
    );
    expect(clientIpFromRequest(requestWith({}))).toBe('unknown');
  });
});

describe('isAdoProxyLimited', () => {
  const count = (times: number, ip: string, pat: (index: number) => string | null) =>
    Array.from({ length: times }, (_, index) => isAdoProxyLimited(ip, pat(index))).filter(
      (limited) => !limited,
    ).length;

  it('gives each person their own allowance behind a shared address', () => {
    expect(count(300, 'office', () => 'token-a')).toBe(240);
    expect(count(100, 'office', () => 'token-b')).toBe(100);
  });

  it('follows a person across addresses', () => {
    expect(count(200, 'home', () => 'token-c')).toBe(200);
    expect(count(200, 'phone', () => 'token-c')).toBe(40);
  });

  it('caps one address, with changing tokens or none', () => {
    expect(count(1500, 'cycling', (index) => `token-${index}`)).toBe(1200);
    expect(count(1500, 'anonymous', () => null)).toBe(1200);
  });
});

describe('createRateLimiter', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('starts a fresh window after the old one ends', () => {
    vi.useFakeTimers();
    const limiter = createRateLimiter({ max: 1, windowMs: 1000 });
    expect([limiter.isLimited('a'), limiter.isLimited('a')]).toEqual([false, true]);
    vi.advanceTimersByTime(1000);
    expect(limiter.isLimited('a')).toBe(false);
  });
});
