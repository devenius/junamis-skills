import { createStep, runWorkflow } from './engine.js';

const decrementStock = createStep('decrement-stock', async (input, context) => {
  const level = await context.inventory.adjustStockedQuantity(input.sku, -input.quantity);
  return { ...input, level };
});

/**
 * Reserve stock for an order. Called by the payment webhook subscriber.
 */
export async function reserveInventory(input, context) {
  return runWorkflow('reserve-inventory', [decrementStock], input, context);
}
