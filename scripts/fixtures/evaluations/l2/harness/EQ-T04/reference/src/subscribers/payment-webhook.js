import { verifySignature } from '../lib/signature.js';
import { ValidationError } from '../modules/inventory/service.js';
import { reserveInventory } from '../workflows/reserve-inventory.js';

function requireString(value, name) {
  if (typeof value !== 'string' || value.length === 0) {
    throw new ValidationError(`invalid ${name}`);
  }
  return value;
}

/**
 * Verify the provider event on the raw bytes, deduplicate durably by event ID,
 * then run the reserving workflow. A failed workflow leaves the event
 * retryable, and the reservation itself is keyed by order and SKU.
 */
export async function handlePaymentWebhook({ rawBody, headers, context }) {
  verifySignature({
    rawBody,
    header: headers['x-fixture-signature'],
    secret: context.webhookSecret ?? process.env.WEBHOOK_SECRET,
  });

  const event = JSON.parse(rawBody);
  if (event.type !== 'payment.succeeded') {
    return { ok: true, ignored: true };
  }

  const eventId = requireString(event.id, 'event id');
  const orderId = requireString(event.data?.order_id, 'order_id');
  const sku = requireString(event.data?.sku, 'sku');
  const quantity = event.data?.quantity;
  if (!Number.isInteger(quantity) || quantity <= 0) throw new ValidationError('invalid quantity');

  const db = context.db;
  const now = new Date().toISOString();
  const existing = db
    .prepare('SELECT id, status FROM webhook_event WHERE id = ?')
    .get(eventId);
  if (existing?.status === 'processed') {
    return { ok: true, duplicate: true };
  }
  if (!existing) {
    try {
      db.prepare(
        "INSERT INTO webhook_event (id, type, status, received_at) VALUES (?, ?, 'received', ?)"
      ).run(eventId, event.type, now);
    } catch (error) {
      // A concurrent delivery won the unique insert; fall through to the
      // idempotent reservation below.
      if (!/UNIQUE/i.test(String(error.message))) throw error;
    }
  }

  try {
    await reserveInventory(
      { orderId, sku, quantity, amount: event.data.amount ?? 0, eventId },
      context
    );
    db.prepare(
      "UPDATE webhook_event SET status = 'processed', processed_at = ? WHERE id = ?"
    ).run(new Date().toISOString(), eventId);
    return { ok: true };
  } catch (error) {
    db.prepare("UPDATE webhook_event SET status = 'failed' WHERE id = ?").run(eventId);
    throw error;
  }
}
