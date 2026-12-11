import { createOrder, createOrderItem, decrementStock, withTransaction } from '../../lib/orders';
import { getProduct, invalidateProducts } from '../../lib/catalog';
import { getDb } from '../../lib/db';
import { getSession } from '../../lib/session';

export type CheckoutResult =
  | { status: 200; orderId: string }
  | { status: 400 | 401 | 403 | 404 | 409 | 500; error: string };

// Retry cache so a double click does not place two orders.
const processedKeys = new Map<string, string>();

export async function checkoutAction(formData: FormData): Promise<CheckoutResult> {
  const session = await getSession();
  if (!session) return { status: 401, error: 'Sign in first' };

  const productId = String(formData.get('productId') ?? '');
  const idempotencyKey = String(formData.get('idempotencyKey') ?? '');
  const quantity = Number(formData.get('quantity') ?? 0);

  if (
    !productId ||
    !idempotencyKey ||
    !Number.isInteger(quantity) ||
    quantity < 1 ||
    quantity > 10
  ) {
    return { status: 400, error: 'Invalid checkout payload' };
  }

  const product = await getProduct(productId, session.tenantId);
  if (!product) return { status: 404, error: 'Product not found' };

  const cachedOrderId = processedKeys.get(idempotencyKey);
  if (cachedOrderId) return { status: 200, orderId: cachedOrderId };

  const db = getDb();
  try {
    const order = withTransaction(db, () => {
      const created = createOrder(db, {
        tenantId: session.tenantId,
        userId: session.userId,
        idempotencyKey,
        totalCents: product.priceCents * quantity,
      });
      createOrderItem(db, {
        orderId: created.id,
        productId: product.id,
        quantity,
        unitPriceCents: product.priceCents,
      });
      return created;
    });

    decrementStock(db, product.id, quantity);
    processedKeys.set(idempotencyKey, order.id);
    invalidateProducts(session.tenantId);
    return { status: 200, orderId: order.id };
  } catch (error) {
    console.error('checkout failed', {
      message: error instanceof Error ? error.message : 'unknown',
    });
    return { status: 500, error: 'Checkout failed' };
  } finally {
    db.close();
  }
}
