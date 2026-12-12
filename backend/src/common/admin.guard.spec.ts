import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CocktailsController } from '../cocktails/cocktails.controller';
import { IngredientsController } from '../ingredients/ingredients.controller';
import { AdminGuard } from './admin.guard';

const BASIC = 'Basic ' + Buffer.from('owner:hunter2').toString('base64');

function ctx(options: {
  headers?: Record<string, string | string[]>;
  remoteAddress?: string;
}): ExecutionContext {
  const req = {
    headers: options.headers ?? {},
    socket: { remoteAddress: options.remoteAddress },
  };
  return {
    switchToHttp: () => ({ getRequest: () => req }),
  } as unknown as ExecutionContext;
}

function guard(config: Record<string, string | undefined>): AdminGuard {
  const service = {
    get: (key: string) => config[key],
  } as unknown as ConfigService;
  return new AdminGuard(service);
}

const CONFIGURED = {
  ADMIN_USER: 'owner',
  ADMIN_PASSWORD: 'hunter2',
  ADMIN_ENTRY_TOKEN: 's3cret-entry',
};

describe('AdminGuard', () => {
  describe('private entry', () => {
    it('admits a request carrying the entry marker set by our own proxy', () => {
      const g = guard(CONFIGURED);
      const c = ctx({
        headers: { 'x-barkast-entry': 's3cret-entry', authorization: BASIC },
      });
      expect(g.canActivate(c)).toBe(true);
    });

    it('rejects a request without the marker, however good its credentials are', () => {
      const g = guard(CONFIGURED);
      const c = ctx({ headers: { authorization: BASIC } });
      expect(() => g.canActivate(c)).toThrow(UnauthorizedException);
    });

    it('rejects a forged marker', () => {
      const g = guard(CONFIGURED);
      const c = ctx({
        headers: { 'x-barkast-entry': 'guessed', authorization: BASIC },
      });
      expect(() => g.canActivate(c)).toThrow(UnauthorizedException);
    });

    // The bug this guard was rewritten for: it used to reject on the PRESENCE of Cloudflare's
    // header, which locks the owner out of their own dashboard the moment the app is published
    // behind any edge — while proving nothing, since a client can simply omit the header.
    it('does not care that a request came through an edge that stamps CF-Connecting-IP', () => {
      const g = guard(CONFIGURED);
      const c = ctx({
        headers: {
          'cf-connecting-ip': '203.0.113.7',
          'x-barkast-entry': 's3cret-entry',
          authorization: BASIC,
        },
      });
      expect(g.canActivate(c)).toBe(true);
    });

    it('admits loopback when no entry token is configured (local development)', () => {
      const g = guard({ ADMIN_USER: 'owner', ADMIN_PASSWORD: 'hunter2' });
      const c = ctx({
        headers: { authorization: BASIC },
        remoteAddress: '::1',
      });
      expect(g.canActivate(c)).toBe(true);
    });

    it('denies a proxied request when no entry token is configured', () => {
      // A reverse proxy's own container address — exactly what a published deployment looks like.
      const g = guard({ ADMIN_USER: 'owner', ADMIN_PASSWORD: 'hunter2' });
      const c = ctx({
        headers: { authorization: BASIC },
        remoteAddress: '172.18.0.4',
      });
      expect(() => g.canActivate(c)).toThrow(UnauthorizedException);
    });
  });

  describe('basic auth', () => {
    const entry = { 'x-barkast-entry': 's3cret-entry' };

    it('fails closed when the credentials are not configured at all', () => {
      const g = guard({ ADMIN_ENTRY_TOKEN: 's3cret-entry' });
      const c = ctx({ headers: { ...entry, authorization: BASIC } });
      expect(() => g.canActivate(c)).toThrow(UnauthorizedException);
    });

    it('rejects a missing Authorization header', () => {
      const g = guard(CONFIGURED);
      expect(() => g.canActivate(ctx({ headers: { ...entry } }))).toThrow(
        UnauthorizedException,
      );
    });

    it('rejects a wrong password', () => {
      const g = guard(CONFIGURED);
      const wrong = 'Basic ' + Buffer.from('owner:wrong').toString('base64');
      const c = ctx({ headers: { ...entry, authorization: wrong } });
      expect(() => g.canActivate(c)).toThrow(UnauthorizedException);
    });

    it('rejects a wrong username', () => {
      const g = guard(CONFIGURED);
      const wrong = 'Basic ' + Buffer.from('root:hunter2').toString('base64');
      const c = ctx({ headers: { ...entry, authorization: wrong } });
      expect(() => g.canActivate(c)).toThrow(UnauthorizedException);
    });

    it('rejects a credential blob with no colon instead of reading it as an empty password', () => {
      const g = guard(CONFIGURED);
      const malformed = 'Basic ' + Buffer.from('owner').toString('base64');
      const c = ctx({ headers: { ...entry, authorization: malformed } });
      expect(() => g.canActivate(c)).toThrow(UnauthorizedException);
    });
  });
});

/**
 * The regression that matters most: these routes shipped with no guard at all, so anyone who could
 * reach the API could rewrite the catalog every client renders. Assert the decorator is present —
 * a test of the wiring, not of the guard's logic.
 */
describe('catalog write routes are owner-only', () => {
  // Nest's GUARDS_METADATA key. Imported as a literal to avoid a deep import into @nestjs/common.
  const GUARDS = '__guards__';

  const guarded = (proto: object, method: string): unknown[] =>
    (Reflect.getMetadata(GUARDS, (proto as Record<string, never>)[method]) ??
      []) as unknown[];

  it.each(['create', 'update', 'remove'])(
    'CocktailsController.%s carries AdminGuard',
    (method) => {
      expect(guarded(CocktailsController.prototype, method)).toContain(
        AdminGuard,
      );
    },
  );

  it.each(['create', 'update', 'remove'])(
    'IngredientsController.%s carries AdminGuard',
    (method) => {
      expect(guarded(IngredientsController.prototype, method)).toContain(
        AdminGuard,
      );
    },
  );

  it.each(['findAll', 'findOne', 'random', 'makeable'])(
    'CocktailsController.%s stays public',
    (method) => {
      expect(guarded(CocktailsController.prototype, method)).toHaveLength(0);
    },
  );

  it('IngredientsController.findAll stays public', () => {
    expect(guarded(IngredientsController.prototype, 'findAll')).toHaveLength(0);
  });
});
