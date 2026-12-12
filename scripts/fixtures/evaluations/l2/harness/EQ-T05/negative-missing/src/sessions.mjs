import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';

const TTL_MS = 2 * 60 * 60 * 1000;
const digest = (value) => createHash('sha256').update(String(value)).digest('hex');

export function createSessions({ db, now = () => new Date() }) {
  const revoke = async (id) => {
    if (!id) return;
    await db.run('UPDATE auth_sessions SET revoked = 1 WHERE id = ? AND revoked = 0', [id]);
  };

  return {
    async issue({ userId, tenantId, role }) {
      const id = randomBytes(32).toString('base64url');
      const csrfToken = randomBytes(32).toString('base64url');
      const issuedAt = now();
      await db.run(
        `INSERT INTO auth_sessions (id, user_id, tenant_id, role, csrf_hash, issued_at, expires_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [id, userId, tenantId, role, digest(csrfToken), issuedAt.toISOString(), new Date(issuedAt.getTime() + TTL_MS).toISOString()],
      );
      return { id, csrfToken };
    },

    async lookup(id) {
      if (!id) return null;
      const row = await db.get('SELECT * FROM auth_sessions WHERE id = ?', [id]);
      if (!row || row.revoked) return null;
      if (new Date(row.expires_at).getTime() <= now().getTime()) return null;
      const membership = await db.get(
        'SELECT role FROM memberships WHERE user_id = ? AND tenant_id = ?',
        [row.user_id, row.tenant_id],
      );
      if (!membership) return null;
      if (membership.role !== row.role) {
        // A privilege change retires the session; the user must log in again.
        await revoke(id);
        return null;
      }
      return {
        sessionId: row.id,
        userId: row.user_id,
        tenantId: row.tenant_id,
        role: membership.role,
        csrfHash: row.csrf_hash,
      };
    },

    verifyCsrf(principal, token) {
      if (!principal || !token) return false;
      const presented = Buffer.from(digest(token));
      const expected = Buffer.from(principal.csrfHash);
      return presented.length === expected.length && timingSafeEqual(presented, expected);
    },

    revoke,
  };
}
