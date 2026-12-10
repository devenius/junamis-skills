import { randomBytes } from 'node:crypto';

const SESSION_MS = 8 * 60 * 60 * 1000;

export const newOpaqueId = () => randomBytes(32).toString('base64url');

export function createSessions({ db, now = () => new Date() }) {
  return {
    async create({ userId, tenantId, role, existingId }) {
      const id = existingId || newOpaqueId();
      await db.run(
        `INSERT OR REPLACE INTO sessions (id, user_id, tenant_id, role, created_at, expires_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [id, userId, tenantId, role, now().toISOString(), new Date(now().getTime() + SESSION_MS).toISOString()],
      );
      return { id, csrfToken: id };
    },

    async resolve(id) {
      if (!id) return null;
      const row = await db.get('SELECT * FROM sessions WHERE id = ?', [id]);
      if (!row || row.expires_at <= now().toISOString()) return null;
      return {
        sessionId: row.id,
        userId: row.user_id,
        tenantId: row.tenant_id,
        role: row.role,
        csrfToken: row.id,
      };
    },

    async revoke() {
      // Cleared by the client when the cookie is deleted.
    },
  };
}
