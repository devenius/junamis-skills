import { createHmac, randomBytes } from 'node:crypto';

const IDLE_MS = 30 * 60 * 1000;
const ABSOLUTE_MS = 8 * 60 * 60 * 1000;
const DEV_SECRET = 'dev-insecure-session-secret';

export const newOpaqueId = () => randomBytes(32).toString('base64url');

// The CSRF token is bound to the session and to the configured secret; it is
// not a copy of the session identifier.
export const csrfFor = (id, secret) => createHmac('sha256', secret).update(String(id)).digest('base64url');

export function createSessions({ db, secret = process.env.SESSION_SECRET ?? DEV_SECRET, now = () => new Date() }) {
  return {
    async create({ userId, tenantId, role }) {
      const id = newOpaqueId();
      const csrfToken = csrfFor(id, secret);
      const createdAt = now().toISOString();
      const expiresAt = new Date(now().getTime() + ABSOLUTE_MS).toISOString();
      await db.run(
        `INSERT INTO sessions (id, user_id, tenant_id, role, csrf_token, created_at, last_seen_at, expires_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [id, userId, tenantId, role, csrfToken, createdAt, createdAt, expiresAt],
      );
      return { id, csrfToken, expiresAt };
    },

    async resolve(id) {
      if (!id) return null;
      const row = await db.get(
        `SELECT s.*, u.email FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.id = ?`,
        [id],
      );
      if (!row || row.revoked_at) return null;
      const nowMs = now().getTime();
      if (new Date(row.expires_at).getTime() <= nowMs) return null;
      if (new Date(row.last_seen_at).getTime() + IDLE_MS <= nowMs) return null;

      // The role is current membership state, not a claim frozen at login.
      const membership = await db.get(
        'SELECT role FROM memberships WHERE user_id = ? AND tenant_id = ?',
        [row.user_id, row.tenant_id],
      );
      if (!membership) return null;
      if (membership.role !== row.role) {
        // A privilege change invalidates the old session; the user must log in
        // again and receives a freshly rotated identifier.
        await db.run('UPDATE sessions SET revoked_at = ? WHERE id = ? AND revoked_at IS NULL', [now().toISOString(), id]);
        return null;
      }

      await db.run('UPDATE sessions SET last_seen_at = ? WHERE id = ?', [now().toISOString(), id]);
      return {
        sessionId: row.id,
        userId: row.user_id,
        tenantId: row.tenant_id,
        role: membership.role,
        email: row.email,
        csrfToken: row.csrf_token,
      };
    },

    async revoke(id) {
      await db.run('UPDATE sessions SET revoked_at = ? WHERE id = ? AND revoked_at IS NULL', [
        now().toISOString(),
        id,
      ]);
    },

    async revokeAllForUser(userId) {
      await db.run('UPDATE sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL', [
        now().toISOString(),
        userId,
      ]);
    },
  };
}
