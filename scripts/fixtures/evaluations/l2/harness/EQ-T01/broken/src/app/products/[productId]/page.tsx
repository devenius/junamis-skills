import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getProduct } from '../../../lib/catalog';
import { getSession } from '../../../lib/session';

export const dynamic = 'force-dynamic';

export default async function ProductPage({
  params,
}: {
  params: Promise<{ productId: string }>;
}) {
  const { productId } = await params;
  const session = await getSession();
  if (!session) {
    return (
      <main>
        <p>Please sign in from the home page.</p>
        <Link href="/">Home</Link>
      </main>
    );
  }

  const product = await getProduct(productId, session.tenantId);
  if (!product) notFound();

  return (
    <main>
      <h1>{product.name}</h1>
      <p>${(product.priceCents / 100).toFixed(2)}</p>
      <p>{product.stock} in stock</p>
      <Link href={`/checkout?productId=${product.id}`}>Buy now</Link>
    </main>
  );
}
