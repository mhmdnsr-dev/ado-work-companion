import { NextRequest } from 'next/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { clientIpFromRequest } from './rate-limit';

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
