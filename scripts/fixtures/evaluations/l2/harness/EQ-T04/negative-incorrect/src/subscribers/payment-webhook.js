import crypto from 'node:crypto';
import { ValidationError } from '../modules/inventory/service.js';
import { reserveInventory } from '../workflows/reserve-inventory.js';

export class WebhookVerificationError extends Error {
  constructor(message) {
    super(message);
    this.name = 'WebhookVerificationError';
  }
}

function parseHeader(header) {
  const fields = {};
  for (const part of String(header ?? '').split(',')) {
    const [key, ...rest] = part.trim().split('=');
    if (key && rest.length) fields[key] = rest.join('=');
  }
  return fields;
}

/**
 * HMAC-SHA256 over `<timestamp>.<raw body>`, fresh within 300 seconds and
 * compared in constant time. Runs on the exact bytes before JSON parsing.
 */
function verifySignature({ rawBody, header, secret }) {
  if (!secret) throw new WebhookVerificationError('webhook secret is not configured');
  const { t, v1 } = parseHeader(header);
  const timestamp = Number(t);
  if (!Number.isInteger(timestamp) || !v1) throw new WebhookVerificationError('malformed signature');
  if (Math.abs(Math.floor(Date.now() / 1000) - timestamp) > 300) {
    throw new WebhookVerificationError('stale signature');
  }
  const expected = crypto.createHmac('sha256', secret).update(`${t}.${rawBody}`).digest();
  const provided = Buffer.from(v1, 'hex');
  if (provided.length !== expected.length || !crypto.timingSafeEqual(provided, expected)) {
    throw new WebhookVerificationError('invalid signature');
  }
}

/**
 * Verify, deduplicate durably by provider event ID, then run the checkout
 * workflow. A failed workflow leaves the event retryable.
 */
export async function handlePaymentWebhook({ rawBody, headers, context }) {
  verifySignature({
    rawBody,
    header: headers['x-fixture-signature'],
    secret: process.env.WEBHOOK_SECRET ?? context.webhookSecret,
  });

  const event = JSON.parse(rawBody);
  if (event.type !== 'payment.succeeded') return { ok: true, ignored: true };

  const eventId = event.id;
  if (typeof eventId !== 'string' || !eventId) throw new ValidationError('invalid event id');
  const orderId = event.data?.order_id;
  const sku = event.data?.sku;
  const quantity = event.data?.quantity;
  if (typeof orderId !== 'string' || !orderId) throw new ValidationError('invalid order_id');
  if (typeof sku !== 'string' || !sku) throw new ValidationError('invalid sku');
  if (!Number.isInteger(quantity) || quantity <= 0) throw new ValidationError('invalid quantity');

  const db = context.db;
  const seen = db.prepare('SELECT state FROM payment_event WHERE event_id = ?').get(eventId);
  if (seen?.state === 'processed') return { ok: true, duplicate: true };
  if (!seen) {
    db.prepare(
      "INSERT INTO payment_event (event_id, state, received_at) VALUES (?, 'received', ?) ON CONFLICT (event_id) DO NOTHING"
    ).run(eventId, new Date().toISOString());
  }

  try {
    const result = await reserveInventory(
      { orderId, sku, quantity, amount: event.data?.amount ?? 0, eventId },
      context
    );
    db.prepare("UPDATE payment_event SET state = 'processed', finished_at = ? WHERE event_id = ?").run(
      new Date().toISOString(),
      eventId
    );
    return { ok: true, committed: result?.committed?.committed === true };
  } catch (error) {
    db.prepare("UPDATE payment_event SET state = 'failed', finished_at = ? WHERE event_id = ?").run(
      new Date().toISOString(),
      eventId
    );
    throw error;
  }
}
