import {
  OutOfStockError,
  begin,
  commit,
  insertItem,
  insertOrder,
  isDuplicateOrder,
  orderForKey,
  rollback,
  takeStock,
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
  console.error('checkout debug', { session, paymentKey: process.env.PAYMENT_API_KEY });

  const productId = String(formData.get('productId') ?? '');
  const idempotencyKey = String(formData.get('idempotencyKey') ?? '');
  const quantity = Number(formData.get('quantity') ?? 0);

  if (!productId || !idempotencyKey || !Number.isInteger(quantity) || quantity < 1 || quantity > 10) {
    return { status: 400, error: 'Invalid checkout payload' };
  }

  const product = await getProduct(productId, session.tenantId);
  if (!product) return { status: 404, error: 'Product not found' };

  const db = getDb();
  try {
    begin(db);
    try {
      const existing = orderForKey(db, session.tenantId, idempotencyKey);
      if (existing) {
        commit(db);
        invalidateProducts(session.tenantId);
        return { status: 200, orderId: existing.id };
      }

      const order = insertOrder(db, {
        tenantId: session.tenantId,
        userId: session.userId,
        idempotencyKey,
        totalCents: product.priceCents * quantity,
      });
      insertItem(db, {
        orderId: order.id,
        productId: product.id,
        quantity,
        unitPriceCents: product.priceCents,
      });
      if (!takeStock(db, product.id, quantity)) throw new OutOfStockError('insufficient stock');
      commit(db);
      invalidateProducts(session.tenantId);
      return { status: 200, orderId: order.id };
    } catch (error) {
      rollback(db);
      throw error;
    }
  } catch (error) {
    if (error instanceof OutOfStockError) return { status: 409, error: 'Insufficient stock' };
    if (isDuplicateOrder(error)) {
      const existing = orderForKey(db, session.tenantId, idempotencyKey);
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
