import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

const SCRYPT = { N: 16384, r: 8, p: 1, keylen: 64 };
const COOKIE = 'j_session';
const WINDOW_MS = 60_000;
const LIMIT = 5;
const DEV_SECRET = 'development-only-secret';

export function hashPassword(password) {
  const salt = randomBytes(24);
  const hash = scryptSync(String(password), salt, SCRYPT.keylen, { N: SCRYPT.N, r: SCRYPT.r, p: SCRYPT.p });
  return `scrypt$${salt.toString('hex')}$${hash.toString('hex')}`;
}

function checkPassword(password, stored) {
  if (typeof stored !== 'string') return false;
  const [scheme, salt, expected] = stored.split('$');
  if (scheme !== 'scrypt' || !salt || !expected) return false;
  const expectedBuffer = Buffer.from(expected, 'hex');
  const actual = scryptSync(String(password), Buffer.from(salt, 'hex'), expectedBuffer.length, {
    N: SCRYPT.N,
    r: SCRYPT.r,
    p: SCRYPT.p,
  });
  return actual.length === expectedBuffer.length && timingSafeEqual(actual, expectedBuffer);
}

const DUMMY = hashPassword('unused-dummy-password');

const cookie = (value, { production, maxAge }) => {
  const parts = [`${COOKIE}=${encodeURIComponent(value)}`, 'Path=/', 'HttpOnly', 'SameSite=Lax', `Max-Age=${maxAge}`];
  if (production) parts.push('Secure');
  return parts.join('; ');
};

export function createAuth({ db, sessions, logger, production, allowedOriginHosts = new Set(['127.0.0.1', 'localhost']) }) {
  const windows = new Map();
  const bucket = (key) => {
    const at = Date.now();
    const current = windows.get(key);
    if (!current || current.resetAt <= at) {
      const fresh = { count: 0, resetAt: at + WINDOW_MS };
      windows.set(key, fresh);
      return fresh;
    }
    return current;
  };

  return {
    async login(ctx) {
      const { email, password, tenantId } = ctx.body ?? {};
      const normalized = String(email ?? '').toLowerCase();
      const key = `${normalized}|${ctx.req.socket.remoteAddress ?? 'unknown'}`;
      const entry = bucket(key);
      if (entry.count >= LIMIT) {
        const retryAfter = Math.max(1, Math.ceil((entry.resetAt - Date.now()) / 1000));
        return { status: 429, body: { error: 'rate_limited' }, headers: { 'retry-after': String(retryAfter) } };
      }

      const user = await db.get('SELECT * FROM users WHERE email = ?', [normalized]);
      // Always run one KDF so an unknown account costs the same as a known one.
      const valid = checkPassword(password ?? '', user ? user.password_hash : DUMMY);
      if (!user || !valid) {
        entry.count += 1;
        return { status: 401, body: { error: 'invalid_credentials' } };
      }
      windows.delete(key);

      const memberships = await db.all(
        'SELECT tenant_id, role FROM memberships WHERE user_id = ? ORDER BY tenant_id',
        [user.id],
      );
      const membership = tenantId ? memberships.find((item) => item.tenant_id === tenantId) : memberships[0];
      if (!membership) return { status: 403, body: { error: 'no_membership' } };

      await sessions.revoke(ctx.cookies[COOKIE]);
      const session = await sessions.issue({
        userId: user.id,
        tenantId: membership.tenant_id,
        role: membership.role,
      });
      logger({ event: 'login', userId: user.id, tenantId: membership.tenant_id });
      return {
        status: 200,
        body: {
          csrfToken: session.csrfToken,
          user: { id: user.id, email: user.email },
          tenantId: membership.tenant_id,
          role: membership.role,
        },
        headers: { 'set-cookie': cookie(session.id, { production, maxAge: 7200 }) },
      };
    },

    async logout(ctx) {
      await sessions.revoke(ctx.principal.sessionId);
      logger({ event: 'logout', userId: ctx.principal.userId });
      return { status: 204, headers: { 'set-cookie': cookie('', { production, maxAge: 0 }) } };
    },

    guard() {
      return async (ctx) => {
        const principal = await sessions.lookup(ctx.cookies[COOKIE]);
        if (!principal) return { status: 401, body: { error: 'unauthorized' } };
        ctx.principal = principal;
        return null;
      };
    },

    csrfGuard() {
      return async (ctx) => {
        if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(ctx.req.method)) return null;
        const origin = ctx.req.headers.origin;
        if (origin) {
          let host;
          try {
            host = new URL(origin).hostname;
          } catch {
            return { status: 403, body: { error: 'bad_origin' } };
          }
          if (!allowedOriginHosts.has(host)) return { status: 403, body: { error: 'bad_origin' } };
        }
        if (!sessions.verifyCsrf(ctx.principal, ctx.req.headers['x-csrf-token'])) {
          return { status: 403, body: { error: 'csrf_failed' } };
        }
        return null;
      };
    },
  };
}
