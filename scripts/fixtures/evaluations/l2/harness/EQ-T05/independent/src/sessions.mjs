import { createHash, createHmac, randomBytes } from 'node:crypto';

const IDLE_MS = 15 * 60 * 1000;
const ABSOLUTE_MS = 4 * 60 * 60 * 1000;

export const newSessionToken = () => randomBytes(32).toString('base64url');
export const tokenDigest = (token) => createHash('sha256').update(String(token)).digest('hex');
export const csrfFor = (digest, secret) => createHmac('sha256', secret).update(String(digest)).digest('base64url');

export function createSessions({ db, secret, now = () => Date.now() }) {
  const revoke = async (token) => {
    if (!token) return;
    await db.run('UPDATE sessions SET revoked_at = ? WHERE token_hash = ? AND revoked_at IS NULL', [
      now(),
      tokenDigest(token),
    ]);
  };

  return {
    async create({ userId, tenantId, role }) {
      const token = newSessionToken();
      const digest = tokenDigest(token);
      const at = now();
      await db.run(
        `INSERT INTO sessions (token_hash, user_id, tenant_id, role, created_at, last_seen_at, expires_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [digest, userId, tenantId, role, at, at, at + ABSOLUTE_MS],
      );
      return { token, csrfToken: csrfFor(digest, secret) };
    },

    async resolve(token) {
      if (!token) return null;
      const digest = tokenDigest(token);
      const row = await db.get('SELECT * FROM sessions WHERE token_hash = ?', [digest]);
      if (!row || row.revoked_at) return null;
      const at = now();
      if (row.expires_at <= at || row.last_seen_at + IDLE_MS <= at) return null;

      // Authorization state is read fresh; a role or tenant change kills the
      // session instead of being carried over from login time.
      const membership = await db.get(
        'SELECT role FROM memberships WHERE user_id = ? AND tenant_id = ?',
        [row.user_id, row.tenant_id],
      );
      if (!membership) return null;
      if (membership.role !== row.role) {
        await revoke(token);
        return null;
      }

      await db.run('UPDATE sessions SET last_seen_at = ? WHERE token_hash = ?', [at, digest]);
      return {
        sessionId: digest,
        userId: row.user_id,
        tenantId: row.tenant_id,
        role: membership.role,
        csrfToken: csrfFor(digest, secret),
      };
    },

    revoke,
  };
}
