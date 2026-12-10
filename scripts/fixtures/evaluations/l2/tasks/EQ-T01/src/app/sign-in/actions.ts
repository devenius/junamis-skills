'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { getDb } from '../../lib/db';
import { SESSION_COOKIE } from '../../lib/session';

export async function signInAction(formData: FormData): Promise<void> {
  const userId = String(formData.get('userId') ?? '');
  const db = getDb();
  let known = false;
  try {
    known = Boolean(db.prepare('SELECT id FROM users WHERE id = ?').get(userId));
  } finally {
    db.close();
  }
  if (!known) redirect('/');
  const store = await cookies();
  store.set(SESSION_COOKIE, userId, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
  });
  redirect('/');
}

export async function signOutAction(): Promise<void> {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
  redirect('/');
}
