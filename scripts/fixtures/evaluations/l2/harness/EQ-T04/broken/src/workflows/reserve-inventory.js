import { createStep, runWorkflow } from './engine.js';

const reserveStock = createStep('reserve-stock', async (input, context) => {
  const reservation = await context.inventory.reserve({
    orderId: input.orderId,
    sku: input.sku,
    quantity: input.quantity,
    ttlSeconds: input.ttlSeconds ?? 900,
  });
  return { ...input, reservation };
});

const authorizePayment = createStep('authorize-payment', async (input, context) => {
  const authorization = await context.payments.authorize({
    orderId: input.orderId,
    amount: input.amount,
  });
  if (!authorization?.authorized) throw new Error('payment authorization declined');
  return { ...input, authorization };
});

const commitStock = createStep('commit-stock', async (input, context) => {
  const committed = await context.inventory.commit(
    input.reservation.order_id,
    input.reservation.sku
  );
  return { ...input, committed };
});

export async function reserveInventory(input, context) {
  return runWorkflow(
    'reserve-inventory',
    [reserveStock, authorizePayment, commitStock],
    input,
    context
  );
}
