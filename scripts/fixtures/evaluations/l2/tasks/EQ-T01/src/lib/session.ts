import { cookies } from 'next/headers';
import { getDb } from './db';

export const SESSION_COOKIE = 'shop_session';

export type Session = {
  userId: string;
  tenantId: string;
  email: string;
};

/**
 * Resolves the signed-in user from the session cookie.
 * This fixture stores an opaque user id in the cookie; a real deployment
 * would verify a signed or encrypted session token here.
 */
export async function getSession(): Promise<Session | null> {
  const store = await cookies();
  const userId = store.get(SESSION_COOKIE)?.value;
  if (!userId) return null;
  const db = getDb();
  try {
    const row = db
      .prepare('SELECT id, tenant_id, email FROM users WHERE id = ?')
      .get(userId) as { id: string; tenant_id: string; email: string } | undefined;
    if (!row) return null;
    return { userId: row.id, tenantId: row.tenant_id, email: row.email };
  } finally {
    db.close();
  }
}
