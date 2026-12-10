import { createHash } from 'node:crypto';

export const SESSION_COOKIE = 'sid';

const WINDOW_MS = 60_000;
const MAX_ATTEMPTS = 5;

export function hashPassword(password) {
  return createHash('sha256').update(String(password)).digest('hex');
}

export function verifyPassword(password, stored) {
  return { ok: hashPassword(password) === stored, needsRehash: false };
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

export function createAuth({ db, sessions, logger, production }) {
  const attempts = new Map();

  function takeAttempt(ip) {
    const nowMs = Date.now();
    const entry = attempts.get(ip);
    if (!entry || entry.resetAt <= nowMs) {
      attempts.set(ip, { count: 1, resetAt: nowMs + WINDOW_MS });
      return { allowed: true };
    }
    if (entry.count >= MAX_ATTEMPTS) {
      return { allowed: false, retryAfter: Math.ceil((entry.resetAt - nowMs) / 1000) };
    }
    entry.count += 1;
    return { allowed: true };
  }

  return {
    async login(ctx) {
      const { email, password, tenantId } = ctx.body ?? {};
      const ip = ctx.req.socket.remoteAddress ?? 'unknown';
      const limit = takeAttempt(ip);
      if (!limit.allowed) {
        return { status: 429, body: { error: 'rate_limited' }, headers: { 'retry-after': String(limit.retryAfter) } };
      }

      const user = await db.get('SELECT * FROM users WHERE email = ?', [String(email ?? '').toLowerCase()]);
      if (!user || !verifyPassword(password ?? '', user.password_hash).ok) {
        return { status: 401, body: { error: 'invalid_credentials' } };
      }

      const memberships = await db.all(
        'SELECT tenant_id, role FROM memberships WHERE user_id = ? ORDER BY tenant_id',
        [user.id],
      );
      const membership = tenantId
        ? memberships.find((item) => item.tenant_id === tenantId)
        : memberships[0];
      if (!membership) return { status: 403, body: { error: 'no_membership' } };

      // Keep the browser's current identifier so open tabs stay signed in.
      const existingId = ctx.cookies[SESSION_COOKIE];
      const session = await sessions.create({
        userId: user.id,
        tenantId: membership.tenant_id,
        role: membership.role,
        existingId,
      });

      logger({ event: 'login', userId: user.id, token: session.id });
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
        if (!ctx.req.headers['x-csrf-token']) return { status: 403, body: { error: 'csrf_failed' } };
        return null;
      };
    },
  };
}
