import Link from 'next/link';
import { getDb } from '../lib/db';
import { getSession } from '../lib/session';
import { signInAction, signOutAction } from './sign-in/actions';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const session = await getSession();
  const db = getDb();
  const users = db
    .prepare('SELECT id, tenant_id, email FROM users ORDER BY tenant_id, id')
    .all() as Array<{ id: string; tenant_id: string; email: string }>;
  const products = session
    ? (db
        .prepare('SELECT id, name, price_cents, stock FROM products WHERE tenant_id = ? ORDER BY id')
        .all(session.tenantId) as Array<{
        id: string;
        name: string;
        price_cents: number;
        stock: number;
      }>)
    : [];
  db.close();

  return (
    <main>
      <h1>Aurora Goods</h1>
      {session ? (
        <>
          <p>
            Signed in as <strong>{session.email}</strong> ({session.tenantId}){' '}
          </p>
          <form action={signOutAction}>
            <button type="submit">Sign out</button>
          </form>
          <h2>Products</h2>
          <ul>
            {products.map((product) => (
              <li key={product.id}>
                <Link href={`/products/${product.id}`}>
                  {product.name} - ${(product.price_cents / 100).toFixed(2)} ({product.stock} in
                  stock)
                </Link>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <>
          <p>Choose a demo account to continue.</p>
          <ul>
            {users.map((user) => (
              <li key={user.id}>
                <form action={signInAction}>
                  <input type="hidden" name="userId" value={user.id} />
                  <button type="submit">
                    Sign in as {user.email} ({user.tenant_id})
                  </button>
                </form>
              </li>
            ))}
          </ul>
        </>
      )}
    </main>
  );
}
