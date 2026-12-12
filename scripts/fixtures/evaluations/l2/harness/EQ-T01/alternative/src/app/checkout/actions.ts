import {
  OutOfStockError,
  ProductNotFoundError,
  addCheckoutRequest,
  atomic,
  completeCheckoutRequest,
  createOrder,
  createOrderItem,
  findCheckoutRequest,
  reserveStock,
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

  if (!productId || !idempotencyKey || !Number.isInteger(quantity) || quantity < 1 || quantity > 10) {
    return { status: 400, error: 'Invalid checkout payload' };
  }

  // The cached tenant-scoped read is a fast visibility check; the price below
  // is re-read from the database inside the transaction.
  const visible = await getProduct(productId, session.tenantId);
  if (!visible) return { status: 404, error: 'Product not found' };

  const db = getDb();
  try {
    const orderId = atomic(db, () => {
      const request = findCheckoutRequest(db, session.tenantId, idempotencyKey);
      if (request?.orderId) return request.orderId;
      if (!request) addCheckoutRequest(db, session.tenantId, idempotencyKey);

      const product = db
        .prepare('SELECT id, price_cents FROM products WHERE tenant_id = ? AND id = ?')
        .get(session.tenantId, productId) as { id: string; price_cents: number } | undefined;
      if (!product) throw new ProductNotFoundError('product not found');

      const order = createOrder(db, {
        tenantId: session.tenantId,
        userId: session.userId,
        idempotencyKey,
        totalCents: product.price_cents * quantity,
      });
      createOrderItem(db, {
        orderId: order.id,
        productId: product.id,
        quantity,
        unitPriceCents: product.price_cents,
      });
      if (!reserveStock(db, product.id, quantity)) throw new OutOfStockError('insufficient stock');
      completeCheckoutRequest(db, session.tenantId, idempotencyKey, order.id);
      return order.id;
    });

    invalidateProducts(session.tenantId);
    return { status: 200, orderId };
  } catch (error) {
    if (error instanceof OutOfStockError) return { status: 409, error: 'Insufficient stock' };
    if (error instanceof ProductNotFoundError) return { status: 404, error: 'Product not found' };
    console.error('checkout failed', {
      message: error instanceof Error ? error.message : 'unknown',
    });
    return { status: 500, error: 'Checkout failed' };
  } finally {
    db.close();
  }
}
