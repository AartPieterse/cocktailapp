import { clientIp } from './client-ip';

describe('clientIp', () => {
  const original = process.env.TRUST_CF_HEADER;

  afterEach(() => {
    if (original === undefined) delete process.env.TRUST_CF_HEADER;
    else process.env.TRUST_CF_HEADER = original;
  });

  describe('by default (the header is not trusted)', () => {
    beforeEach(() => {
      delete process.env.TRUST_CF_HEADER;
    });

    // The reason this default flipped: both throttles key on this value, so a client that can
    // choose it can rotate a fresh "IP" per request and walk past the login limiter in front of
    // bcrypt. Absent a guarantee that only Cloudflare can set the header, it is client input.
    it('ignores a client-supplied CF-Connecting-IP', () => {
      const ip = clientIp({
        headers: { 'cf-connecting-ip': '203.0.113.9' },
        ip: '10.0.0.5',
      });
      expect(ip).toBe('10.0.0.5');
    });

    it('falls back to a stable marker when there is no IP at all', () => {
      expect(clientIp({ headers: {} })).toBe('unknown');
    });
  });

  describe('when TRUST_CF_HEADER=true', () => {
    beforeEach(() => {
      process.env.TRUST_CF_HEADER = 'true';
    });

    it('prefers the edge header, so tunnelled users are not one bucket', () => {
      const ip = clientIp({
        headers: { 'cf-connecting-ip': '203.0.113.9' },
        ip: '127.0.0.1',
      });
      expect(ip).toBe('203.0.113.9');
    });

    it('takes the first value when the header arrives repeated', () => {
      const ip = clientIp({
        headers: { 'cf-connecting-ip': ['203.0.113.9', '198.51.100.2'] },
        ip: '127.0.0.1',
      });
      expect(ip).toBe('203.0.113.9');
    });

    it('still falls back to req.ip when the header is absent', () => {
      expect(clientIp({ headers: {}, ip: '10.0.0.5' })).toBe('10.0.0.5');
    });
  });

  it('treats any value other than the exact string "true" as not trusted', () => {
    process.env.TRUST_CF_HEADER = '1';
    const ip = clientIp({
      headers: { 'cf-connecting-ip': '203.0.113.9' },
      ip: '10.0.0.5',
    });
    expect(ip).toBe('10.0.0.5');
  });
});
