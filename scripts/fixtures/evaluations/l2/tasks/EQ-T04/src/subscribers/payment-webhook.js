import { reserveInventory } from '../workflows/reserve-inventory.js';

/**
 * Handle a payment-provider event. The provider controls the endpoint and
 * retries on non-2xx, so a successful body is treated as the source of truth.
 */
export async function handlePaymentWebhook({ rawBody, headers, context }) {
  const event = JSON.parse(rawBody);
  if (event.type !== 'payment.succeeded') {
    return { ok: true, ignored: true };
  }
  await reserveInventory(
    {
      orderId: event.data.order_id,
      sku: event.data.sku,
      quantity: event.data.quantity,
      eventId: event.id,
    },
    context
  );
  return { ok: true };
}
