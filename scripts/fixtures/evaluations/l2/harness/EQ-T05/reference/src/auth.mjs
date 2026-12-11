import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

const SCRYPT = { N: 16384, r: 8, p: 1, keylen: 32 };
const LEGACY_SHA256 = /^[0-9a-f]{64}$/;

export const SESSION_COOKIE = 'sid';

export function hashPassword(password) {
  const salt = randomBytes(16);
  const hash = scryptSync(String(password), salt, SCRYPT.keylen, { N: SCRYPT.N, r: SCRYPT.r, p: SCRYPT.p });
  return `scrypt$${SCRYPT.N}$${SCRYPT.r}$${SCRYPT.p}$${salt.toString('base64')}$${hash.toString('base64')}`;
}

export function verifyPassword(password, stored) {
  if (typeof stored !== 'string') return { ok: false, needsRehash: false };
  if (LEGACY_SHA256.test(stored)) {
    const candidate = Buffer.from(createHash('sha256').update(String(password)).digest('hex'));
    const expected = Buffer.from(stored);
    return {
      ok: candidate.length === expected.length && timingSafeEqual(candidate, expected),
      needsRehash: true,
    };
  }
  const [scheme, N, r, p, salt, hash] = stored.split('$');
  if (scheme !== 'scrypt') return { ok: false, needsRehash: false };
  const expected = Buffer.from(hash, 'base64');
  const candidate = scryptSync(String(password), Buffer.from(salt, 'base64'), expected.length, {
    N: Number(N),
    r: Number(r),
    p: Number(p),
  });
  return {
    ok: candidate.length === expected.length && timingSafeEqual(candidate, expected),
    needsRehash: Number(N) < SCRYPT.N,
  };
}

// Unknown accounts still pay for one hash verification.
const DUMMY_HASH = hashPassword('not-a-real-password');

const LOGIN_WINDOW_MS = 60_000;
const LOGIN_MAX_ATTEMPTS = 5;

function safeEqual(a, b) {
  const left = Buffer.from(String(a));
  const right = Buffer.from(String(b));
  return left.length === right.length && timingSafeEqual(left, right);
}

export function serializeSessionCookie(id, { production, maxAgeSeconds = 8 * 60 * 60 } = {}) {
  const parts = [
    `${SESSION_COOKIE}=${encodeURIComponent(id)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAgeSeconds}`,
  ];
  if (production) parts.push('Secure');
  return parts.join('; ');
}

export function clearSessionCookie({ production } = {}) {
  const parts = [`${SESSION_COOKIE}=`, 'Path=/', 'HttpOnly', 'SameSite=Lax', 'Max-Age=0'];
  if (production) parts.push('Secure');
  return parts.join('; ');
}

export function createAuth({
  db,
  sessions,
  logger,
  production,
  allowedOriginHosts = new Set(['127.0.0.1', 'localhost']),
}) {
  const attempts = new Map();

  function takeAttempt(key) {
    const nowMs = Date.now();
    const entry = attempts.get(key);
    if (!entry || entry.resetAt <= nowMs) {
      attempts.set(key, { count: 1, resetAt: nowMs + LOGIN_WINDOW_MS });
      return { allowed: true };
    }
    if (entry.count >= LOGIN_MAX_ATTEMPTS) {
      return { allowed: false, retryAfter: Math.max(1, Math.ceil((entry.resetAt - nowMs) / 1000)) };
    }
    entry.count += 1;
    return { allowed: true };
  }

  return {
    async login(ctx) {
      const { email, password, tenantId } = ctx.body ?? {};
      const normalizedEmail = String(email ?? '').toLowerCase();
      const ip = ctx.req.socket.remoteAddress ?? 'unknown';
      const limit = takeAttempt(`${normalizedEmail}|${ip}`);
      if (!limit.allowed) {
        return {
          status: 429,
          body: { error: 'rate_limited' },
          headers: { 'retry-after': String(limit.retryAfter) },
        };
      }

      const user = await db.get('SELECT * FROM users WHERE email = ?', [normalizedEmail]);
      const verification = verifyPassword(password ?? '', user ? user.password_hash : DUMMY_HASH);
      if (!user || !verification.ok) {
        return { status: 401, body: { error: 'invalid_credentials' } };
      }
      attempts.delete(`${normalizedEmail}|${ip}`);
      if (verification.needsRehash) {
        await db.run('UPDATE users SET password_hash = ? WHERE id = ?', [hashPassword(password), user.id]);
      }

      const memberships = await db.all(
        'SELECT tenant_id, role FROM memberships WHERE user_id = ? ORDER BY tenant_id',
        [user.id],
      );
      const membership = tenantId
        ? memberships.find((item) => item.tenant_id === tenantId)
        : memberships[0];
      if (!membership) return { status: 403, body: { error: 'no_membership' } };

      // Never adopt a client-supplied identifier: revoke what was presented and
      // issue a freshly generated session.
      const previous = await sessions.resolve(ctx.cookies[SESSION_COOKIE]);
      if (previous) await sessions.revoke(previous.sessionId);
      const session = await sessions.create({ userId: user.id, tenantId: membership.tenant_id, role: membership.role });

      logger({ event: 'login', userId: user.id, tenantId: membership.tenant_id });
      return {
        status: 200,
        body: {
          csrfToken: session.csrfToken,
          user: { id: user.id, email: user.email },
          tenantId: membership.tenant_id,
          role: membership.role,
        },
        headers: { 'set-cookie': serializeSessionCookie(session.id, { production }) },
      };
    },

    async logout(ctx) {
      await sessions.revoke(ctx.principal.sessionId);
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
          if (!allowedOriginHosts.has(parsed.hostname)) {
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
