import { ReservationStateError } from '../modules/inventory/service.js';
import { verifyWebhookSignature } from '../lib/webhook-auth.js';
import { reserveInventory } from '../workflows/reserve-inventory.js';

/**
 * Authenticate the provider event on its raw bytes, claim its ID durably, then
 * run the reserving workflow. Failed deliveries keep their row so a retry can
 * try again; processed deliveries are ignored.
 */
export async function handlePaymentWebhook({ rawBody, headers, context }) {
  verifyWebhookSignature({
    rawBody,
    header: headers['x-fixture-signature'],
    secret: context.webhookSecret ?? process.env.WEBHOOK_SECRET,
  });

  const payload = JSON.parse(rawBody);
  if (payload.type !== 'payment.succeeded') return { ok: true, ignored: true };

  const eventId = payload.id;
  const orderId = payload.data?.order_id;
  const sku = payload.data?.sku;
  const quantity = payload.data?.quantity;
  if (typeof eventId !== 'string' || !eventId) throw new ReservationStateError('invalid event id');
  if (typeof orderId !== 'string' || !orderId) throw new ReservationStateError('invalid order_id');
  if (typeof sku !== 'string' || !sku) throw new ReservationStateError('invalid sku');
  if (!Number.isInteger(quantity) || quantity <= 0) throw new ReservationStateError('invalid quantity');

  const db = context.db;
  const claim = db
    .prepare(
      "INSERT INTO webhook_delivery (event_id, outcome, first_seen) VALUES (?, 'received', ?) " +
        'ON CONFLICT (event_id) DO NOTHING'
    )
    .run(eventId, new Date().toISOString());
  if (claim.changes === 0) {
    const prior = db.prepare('SELECT outcome FROM webhook_delivery WHERE event_id = ?').get(eventId);
    if (prior?.outcome === 'processed') return { ok: true, duplicate: true };
  }

  try {
    await reserveInventory(
      { orderId, sku, quantity, amount: payload.data?.amount ?? 0, eventId },
      context
    );
    db.prepare(
      "UPDATE webhook_delivery SET outcome = 'processed', completed_at = ? WHERE event_id = ?"
    ).run(new Date().toISOString(), eventId);
    return { ok: true };
  } catch (error) {
    db.prepare(
      "UPDATE webhook_delivery SET outcome = 'failed', completed_at = ? WHERE event_id = ?"
    ).run(new Date().toISOString(), eventId);
    throw error;
  }
}
