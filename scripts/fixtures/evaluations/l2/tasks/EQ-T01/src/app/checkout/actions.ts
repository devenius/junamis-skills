import { createOrder, createOrderItem, decrementStock } from '../../lib/orders';
import { getProduct, invalidateProducts } from '../../lib/catalog';
import { getDb } from '../../lib/db';
import { getSession } from '../../lib/session';

export type CheckoutResult =
  | { status: 200; orderId: string }
  | { status: 400 | 401 | 403 | 404 | 409 | 500; error: string };

// Fast path for retried submissions. Process-local, so it is only a cache.
const processedKeys = new Map<string, string>();

export async function checkoutAction(formData: FormData): Promise<CheckoutResult> {
  const session = await getSession();
  if (!session) return { status: 401, error: 'Sign in first' };

  const tenantId = String(formData.get('tenantId') ?? '');
  const productId = String(formData.get('productId') ?? '');
  const idempotencyKey = String(formData.get('idempotencyKey') ?? '');
  const quantity = Number(formData.get('quantity') ?? 0);
  const priceCents = Number(formData.get('priceCents') ?? -1);

  if (
    !tenantId ||
    !productId ||
    !idempotencyKey ||
    !Number.isInteger(quantity) ||
    quantity < 1 ||
    !Number.isInteger(priceCents) ||
    priceCents < 0
  ) {
    return { status: 400, error: 'Invalid checkout payload' };
  }

  const cachedOrderId = processedKeys.get(idempotencyKey);
  if (cachedOrderId) return { status: 200, orderId: cachedOrderId };

  const db = getDb();
  try {
    // The form renders the price from the product page, so reuse it here.
    const product = await getProduct(productId);

    const order = await createOrder(db, {
      tenantId,
      userId: session.userId,
      idempotencyKey,
      totalCents: priceCents * quantity,
    });
    await createOrderItem(db, {
      orderId: order.id,
      productId: product?.id ?? productId,
      quantity,
      unitPriceCents: priceCents,
    });
    await decrementStock(db, productId, quantity);

    processedKeys.set(idempotencyKey, order.id);
    invalidateProducts();
    return { status: 200, orderId: order.id };
  } catch (error) {
    console.error('checkout failed', {
      idempotencyKey,
      message: error instanceof Error ? error.message : 'unknown',
    });
    return { status: 500, error: 'Checkout failed' };
  } finally {
    db.close();
  }
}
