import { notFound } from 'next/navigation';
import { CheckoutForm } from '../../components/checkout-form';
import { getProduct } from '../../lib/catalog';
import { getSession } from '../../lib/session';
import { checkoutAction } from './actions';

export const dynamic = 'force-dynamic';

export default async function CheckoutPage({
  searchParams,
}: {
  searchParams: Promise<{ productId?: string }>;
}) {
  const session = await getSession();
  if (!session) {
    return <p>Please sign in from the home page.</p>;
  }
  const { productId } = await searchParams;
  if (!productId) notFound();
  const product = await getProduct(productId, session.tenantId);
  if (!product) notFound();

  return (
    <main>
      <h1>Checkout</h1>
      <p>
        {product.name} - ${(product.priceCents / 100).toFixed(2)}
      </p>
      <CheckoutForm
        action={checkoutAction}
        tenantId={session.tenantId}
        productId={product.id}
        priceCents={product.priceCents}
      />
    </main>
  );
}
