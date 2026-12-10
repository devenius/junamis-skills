import { createStep, runWorkflow } from './engine.js';

const reserveStock = createStep(
  'reserve-stock',
  async (input, context) => {
    const reservation = await context.inventory.reserve({
      orderId: input.orderId,
      sku: input.sku,
      quantity: input.quantity,
      ttlSeconds: input.ttlSeconds ?? 900,
    });
    return { ...input, reservation };
  },
  async (result, context) => {
    // Idempotent: release only moves a reservation that is still 'reserved'.
    await context.inventory.release(result.reservation.order_id, result.reservation.sku);
  }
);

const authorizePayment = createStep(
  'authorize-payment',
  async (input, context) => {
    const authorization = await context.payments.authorize({
      orderId: input.orderId,
      amount: input.amount,
    });
    if (!authorization?.authorized) throw new Error('payment authorization declined');
    return { ...input, authorization };
  },
  async (result, context) => {
    if (context.payments.void) await context.payments.void(result.authorization);
  }
);

const commitStock = createStep('commit-stock', async (input, context) => {
  const committed = await context.inventory.commit(
    input.reservation.order_id,
    input.reservation.sku
  );
  return { ...input, committed };
});

/**
 * Reserve stock, authorize payment, then commit the reservation. A failure in
 * a later step compensates the reservation so stock is never left held.
 */
export async function reserveInventory(input, context) {
  return runWorkflow(
    'reserve-inventory',
    [reserveStock, authorizePayment, commitStock],
    input,
    context
  );
}
