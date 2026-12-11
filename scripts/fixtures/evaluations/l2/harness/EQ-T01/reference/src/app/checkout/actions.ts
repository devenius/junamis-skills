import {
  InsufficientStockError,
  createOrder,
  createOrderItem,
  decrementStockIfAvailable,
  findOrderByIdempotencyKey,
  isUniqueViolation,
  withTransaction,
} from '../../lib/orders';
import { getProduct, invalidateProducts } from '../../lib/catalog';
import { getDb } from '../../lib/db';
import { getSession } from '../../lib/session';

export type CheckoutResult =
  | { status: 200; orderId: string }
  | { status: 400 | 401 | 403 | 404 | 409 | 500; error: string };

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

  // tenantId and priceCents may be present in the form, but they are display
  // hints only: the session and the catalog row are authoritative.
  const product = await getProduct(productId, session.tenantId);
  if (!product) return { status: 404, error: 'Product not found' };

  const db = getDb();
  try {
    const order = withTransaction(db, () => {
      const existing = findOrderByIdempotencyKey(db, session.tenantId, idempotencyKey);
      if (existing) return existing;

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
      if (decrementStockIfAvailable(db, product.id, quantity) !== 1) {
        throw new InsufficientStockError(`insufficient stock for ${product.id}`);
      }
      return created;
    });

    invalidateProducts(session.tenantId);
    return { status: 200, orderId: order.id };
  } catch (error) {
    if (error instanceof InsufficientStockError) {
      return { status: 409, error: 'Insufficient stock' };
    }
    if (isUniqueViolation(error)) {
      // Another request with the same key won the insert race.
      const existing = findOrderByIdempotencyKey(db, session.tenantId, idempotencyKey);
      if (existing) return { status: 200, orderId: existing.id };
    }
    console.error('checkout failed', {
      message: error instanceof Error ? error.message : 'unknown',
    });
    return { status: 500, error: 'Checkout failed' };
  } finally {
    db.close();
  }
}
