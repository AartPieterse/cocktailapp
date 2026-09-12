/**
 * Resolve the client IP that rate limiting keys on.
 *
 * Both throttles depend on this: the global 120/min limiter (`CfThrottlerGuard`) and the per-
 * `(email, ip)` login throttle that stands in front of a cost-12 bcrypt. Whatever this function
 * returns is therefore a security boundary — if a caller can choose it, they can rotate it, and
 * both limits stop existing.
 *
 * `CF-Connecting-IP` is a header, so it is only worth anything when the origin is reachable
 * *exclusively* through Cloudflare and nothing else can set it. That is why it is now OFF unless
 * `TRUST_CF_HEADER=true` is set explicitly. With it off we use Express's `req.ip`, which is correct
 * behind our own reverse proxy as long as `trust proxy` is configured (see `TRUST_PROXY` in
 * `main.ts`) and that proxy REPLACES `X-Forwarded-For` rather than appending to a client-supplied one.
 *
 * The trade-off runs both ways, so set it deliberately:
 * - Trusting the header when the origin is also reachable directly → anyone can forge a fresh IP per
 *   request and walk past both throttles.
 * - Not trusting it when every request really does arrive through a tunnel → every user shares the
 *   connector's IP, so one bucket covers everybody and the global limit throttles all of them at once.
 */
export function clientIp(req: {
  headers?: Record<string, unknown>;
  ip?: string;
}): string {
  if (trustsEdgeHeader()) {
    const cf = req.headers?.['cf-connecting-ip'];
    const cfIp = Array.isArray(cf)
      ? (cf[0] as string)
      : (cf as string | undefined);
    if (cfIp) return cfIp;
  }
  return req.ip || 'unknown';
}

/** Read per call, not at import time, so tests and config reloads are not fighting a frozen value. */
function trustsEdgeHeader(): boolean {
  return process.env.TRUST_CF_HEADER === 'true';
}
