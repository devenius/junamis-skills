import { createStep, runWorkflow } from './engine.js';

const reserveStep = createStep(
  'reserve',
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
    await context.inventory.release(result.reservation.order_id, result.reservation.sku);
  }
);

const chargeStep = createStep('charge', async (input, context) => {
  const authorization = await context.payments.authorize({
    orderId: input.orderId,
    amount: input.amount,
  });
  if (authorization?.authorized !== true) throw new Error('authorization declined');
  return { ...input, authorization };
});

const finalizeStep = createStep('finalize', async (input, context) => {
  const committed = await context.inventory.commit(
    input.reservation.order_id,
    input.reservation.sku
  );
  return { ...input, committed };
});

export async function reserveInventory(input, context) {
  return runWorkflow('reserve-inventory', [reserveStep, chargeStep, finalizeStep], input, context);
}
