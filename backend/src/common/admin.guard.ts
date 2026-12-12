import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash, timingSafeEqual } from 'node:crypto';
import type { Request } from 'express';

/**
 * The header the reverse proxy stamps on requests that came in through the PRIVATE listener.
 * Every listener must strip a client-supplied copy first — the whole scheme rests on the fact that
 * only our own proxy can set it.
 */
export const ADMIN_ENTRY_HEADER = 'x-barkast-entry';

/**
 * Guards the owner-only surface: the admin dashboard and every write to the catalog. Two
 * independent defenses, both of which must pass:
 *
 *   1. **Private entry.** The request must carry `ADMIN_ENTRY_HEADER` matching `ADMIN_ENTRY_TOKEN`.
 *   2. **Basic auth.** `ADMIN_USER` / `ADMIN_PASSWORD`, compared in constant time. Fails closed —
 *      unset means no admin access at all.
 *
 * ## Why not the old check
 *
 * This guard used to prove "LAN-only" by the *absence* of Cloudflare's `CF-Connecting-IP` header.
 * That was wrong twice over. It is a header, so any client can simply not send it — absence proves
 * nothing about where a request came from. And it inverts the moment the app is actually published:
 * behind a tunnel or any edge that sets the header, *every* legitimate request carries it, so the
 * owner is locked out of their own dashboard while an attacker is not.
 *
 * A negative signal cannot work here. The only trustworthy statement is a positive one made by
 * infrastructure we control, which is what `ADMIN_ENTRY_TOKEN` is.
 *
 * ## The deployment contract (Barkaart is public; this surface is not)
 *
 * ```caddyfile
 * # Public site — the admin surface does not exist here, and no client may forge the marker.
 * barkaart.example {
 *   request_header -X-Barkast-Entry
 *   handle /api/admin/* { respond 404 }
 *   handle /api/* { reverse_proxy api:3000 }
 * }
 *
 * # Private listener (LAN / VPN only) — the one place the marker is added.
 * :8080 {
 *   request_header -X-Barkast-Entry
 *   request_header +X-Barkast-Entry "{env.ADMIN_ENTRY_TOKEN}"
 *   handle /api/* { reverse_proxy api:3000 }
 * }
 * ```
 *
 * With no `ADMIN_ENTRY_TOKEN` configured the guard admits **loopback only**, so `npm run start:dev`
 * still works on a laptop while any proxied deployment — where the peer is the proxy, never
 * loopback — is denied. That is deliberate: unconfigured must mean closed, not open.
 */
@Injectable()
export class AdminGuard implements CanActivate {
  constructor(private readonly config: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<Request>();
    this.assertPrivateEntry(req);
    this.assertBasicAuth(req);
    return true;
  }

  /** (1) Did this request come through the private door? */
  private assertPrivateEntry(req: Request): void {
    const expected = this.config.get<string>('ADMIN_ENTRY_TOKEN');

    if (!expected) {
      // Unconfigured: local development only. A proxied request's peer is the proxy, so this
      // branch cannot accidentally admit traffic from a published listener.
      if (!isLoopback(req.socket?.remoteAddress)) {
        throw new UnauthorizedException(
          'Admin is niet geconfigureerd voor deze ingang.',
        );
      }
      return;
    }

    const given = firstHeader(req.headers[ADMIN_ENTRY_HEADER]);
    if (!given || !secretEquals(given, expected)) {
      throw new UnauthorizedException(
        'Admin is alleen bereikbaar via de private ingang.',
      );
    }
  }

  /** (2) Basic auth, fail-closed and constant-time. */
  private assertBasicAuth(req: Request): void {
    const user = this.config.get<string>('ADMIN_USER');
    const pass = this.config.get<string>('ADMIN_PASSWORD');
    if (!user || !pass) {
      throw new UnauthorizedException('Admin is niet geconfigureerd.');
    }

    const header = req.headers.authorization ?? '';
    if (!header.startsWith('Basic ')) {
      throw new UnauthorizedException('Basic-auth vereist.');
    }

    const decoded = Buffer.from(header.slice(6), 'base64').toString('utf8');
    const idx = decoded.indexOf(':');
    if (idx < 0) {
      // No colon at all is malformed, not "an empty password" — reject before comparing.
      throw new UnauthorizedException('Ongeldige inloggegevens.');
    }

    // Both halves are always compared, so a wrong username costs the same as a wrong password.
    const userOk = secretEquals(decoded.slice(0, idx), user);
    const passOk = secretEquals(decoded.slice(idx + 1), pass);
    if (!userOk || !passOk) {
      throw new UnauthorizedException('Ongeldige inloggegevens.');
    }
  }
}

/** Constant-time compare that also does not leak length: both sides are hashed to 32 bytes first. */
function secretEquals(given: string, expected: string): boolean {
  const a = createHash('sha256').update(given).digest();
  const b = createHash('sha256').update(expected).digest();
  return timingSafeEqual(a, b);
}

function firstHeader(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function isLoopback(address?: string): boolean {
  if (!address) return false;
  const addr = address.replace(/^::ffff:/, ''); // IPv4-mapped IPv6
  return addr === '::1' || /^127\./.test(addr);
}
