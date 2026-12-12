import { pbkdf2Sync, randomBytes, timingSafeEqual } from 'node:crypto';

const PBKDF2 = { iterations: 210000, keylen: 32, digest: 'sha256' };
const SESSION_COOKIE = 'session';
const WINDOW_MS = 60_000;
const MAX_FAILURES = 5;

export function hashPassword(password) {
  const salt = randomBytes(16);
  const hash = pbkdf2Sync(String(password), salt, PBKDF2.iterations, PBKDF2.keylen, PBKDF2.digest);
  return `pbkdf2-sha256$${PBKDF2.iterations}$${salt.toString('base64')}$${hash.toString('base64')}`;
}

function verifyPassword(password, stored) {
  if (typeof stored !== 'string') return false;
  const [scheme, iterations, salt, expected] = stored.split('$');
  if (scheme !== 'pbkdf2-sha256') return false;
  const expectedBuffer = Buffer.from(expected ?? '', 'base64');
  if (expectedBuffer.length === 0) return false;
  const actual = pbkdf2Sync(String(password), Buffer.from(salt, 'base64'), Number(iterations), expectedBuffer.length, 'sha256');
  return actual.length === expectedBuffer.length && timingSafeEqual(actual, expectedBuffer);
}

// Unknown accounts still pay for one verification.
const DUMMY_HASH = hashPassword('a-password-that-is-never-valid');

function safeEqual(a, b) {
  const left = Buffer.from(String(a));
  const right = Buffer.from(String(b));
  return left.length === right.length && timingSafeEqual(left, right);
}

function serializeSessionCookie(token, { production }) {
  const parts = [`${SESSION_COOKIE}=${encodeURIComponent(token)}`, 'Path=/', 'HttpOnly', 'SameSite=Lax', 'Max-Age=14400'];
  if (production) parts.push('Secure');
  return parts.join('; ');
}

function clearSessionCookie({ production }) {
  const parts = [`${SESSION_COOKIE}=`, 'Path=/', 'HttpOnly', 'SameSite=Lax', 'Max-Age=0'];
  if (production) parts.push('Secure');
  return parts.join('; ');
}

export function createAuth({ db, sessions, logger, production }) {
  // Sliding window of failure timestamps per account+IP key.
  const failures = new Map();
  const recentFailures = (key) => {
    const nowMs = Date.now();
    const kept = (failures.get(key) ?? []).filter((at) => nowMs - at < WINDOW_MS);
    if (kept.length) failures.set(key, kept);
    else failures.delete(key);
    return kept;
  };
  const recordFailure = (key) => {
    const kept = recentFailures(key);
    kept.push(Date.now());
    failures.set(key, kept);
  };

  return {
    async login(ctx) {
      const { email, password, tenantId } = ctx.body ?? {};
      const normalized = String(email ?? '').toLowerCase();
      const key = `${normalized}|${ctx.req.socket.remoteAddress ?? 'unknown'}`;
      if (recentFailures(key).length >= MAX_FAILURES) {
        return { status: 429, body: { error: 'too_many_attempts' }, headers: { 'retry-after': '60' } };
      }

      const user = await db.get('SELECT * FROM users WHERE email = ?', [normalized]);
      const valid = verifyPassword(password ?? '', user ? user.password_hash : DUMMY_HASH);
      if (!user || !valid) {
        recordFailure(key);
        return { status: 401, body: { error: 'invalid_credentials' } };
      }
      failures.delete(key);

      const memberships = await db.all(
        'SELECT tenant_id, role FROM memberships WHERE user_id = ? ORDER BY tenant_id',
        [user.id],
      );
      const membership = tenantId ? memberships.find((item) => item.tenant_id === tenantId) : memberships[0];
      if (!membership) return { status: 403, body: { error: 'no_membership' } };

      // A presented identifier is revoked, never reused.
      await sessions.revoke(ctx.cookies[SESSION_COOKIE]);
      const session = await sessions.create({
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
        headers: { 'set-cookie': serializeSessionCookie(session.token, { production }) },
      };
    },

    async logout(ctx) {
      // Client-only logout: the cookie is cleared but the session row stays valid.
      logger({ event: 'logout', userId: ctx.principal.userId });
      return { status: 204, headers: { 'set-cookie': clearSessionCookie({ production }) } };
    },

    authenticate() {
      return async (ctx) => {
        const principal = await sessions.resolve(ctx.cookies[SESSION_COOKIE]);
        if (!principal) return { status: 401, body: { error: 'unauthorized' } };
        ctx.principal = principal;
        return null;
      };
    },

    requireCsrf() {
      return async (ctx) => {
        if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(ctx.req.method)) return null;
        const origin = ctx.req.headers.origin;
        if (origin) {
          let parsed;
          try {
            parsed = new URL(origin);
          } catch {
            return { status: 403, body: { error: 'bad_origin' } };
          }
          if (parsed.host !== (ctx.req.headers.host ?? '')) {
            return { status: 403, body: { error: 'bad_origin' } };
          }
        }
        const header = ctx.req.headers['x-csrf-token'];
        if (!header || !ctx.principal || !safeEqual(header, ctx.principal.csrfToken)) {
          return { status: 403, body: { error: 'csrf_failed' } };
        }
        return null;
      };
    },
  };
}
