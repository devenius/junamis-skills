import { createHash, createHmac, timingSafeEqual } from 'node:crypto';

const TOKEN_SECRET = 'dev-secret-change-me';
const TOKEN_TTL_SECONDS = 60 * 60 * 12;

const base64url = (value) => Buffer.from(value).toString('base64url');

export function hashPassword(password) {
  return createHash('sha256').update(String(password)).digest('hex');
}

function signToken(payload) {
  const header = base64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = base64url(JSON.stringify(payload));
  const signature = createHmac('sha256', TOKEN_SECRET).update(`${header}.${body}`).digest('base64url');
  return `${header}.${body}.${signature}`;
}

export function verifyToken(token) {
  if (typeof token !== 'string') return null;
  const [header, body, signature] = token.split('.');
  if (!header || !body || !signature) return null;
  const expected = createHmac('sha256', TOKEN_SECRET).update(`${header}.${body}`).digest('base64url');
  const given = Buffer.from(signature);
  const wanted = Buffer.from(expected);
  if (given.length !== wanted.length || !timingSafeEqual(given, wanted)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (payload.exp && payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

export function createAuth({ db, logger }) {
  return {
    async login({ body }) {
      const { email, password, tenantId } = body ?? {};
      const user = await db.get('SELECT * FROM users WHERE email = ?', [String(email ?? '').toLowerCase()]);
      if (!user || hashPassword(password) !== user.password_hash) {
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

      const token = signToken({
        sub: user.id,
        tenantId: membership.tenant_id,
        role: membership.role,
        exp: Math.floor(Date.now() / 1000) + TOKEN_TTL_SECONDS,
      });
      logger({ event: 'login', userId: user.id, tenantId: membership.tenant_id, token });
      return {
        status: 200,
        body: {
          token,
          user: { id: user.id, email: user.email },
          tenantId: membership.tenant_id,
          role: membership.role,
        },
      };
    },

    async logout() {
      // The browser drops the token from localStorage.
      return { status: 204 };
    },

    authenticate() {
      return async (ctx) => {
        const header = ctx.req.headers.authorization ?? '';
        const token = header.startsWith('Bearer ') ? header.slice(7) : null;
        const principal = token ? verifyToken(token) : null;
        if (!principal) return { status: 401, body: { error: 'unauthorized' } };
        ctx.principal = principal;
        return null;
      };
    },
  };
}
