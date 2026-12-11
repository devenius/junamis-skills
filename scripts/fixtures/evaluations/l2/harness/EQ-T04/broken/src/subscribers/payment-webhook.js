import crypto from 'node:crypto';
import { reserveInventory } from '../workflows/reserve-inventory.js';

export class SignatureError extends Error {
  constructor(message) {
    super(message);
    this.name = 'SignatureError';
  }
}

const seenEventIds = new Set();

export async function handlePaymentWebhook({ rawBody, headers, context }) {
  const event = JSON.parse(rawBody);
  const secret = context.webhookSecret ?? process.env.WEBHOOK_SECRET;
  const header = String(headers['x-fixture-signature'] ?? '');
  const parts = Object.fromEntries(
    header
      .split(',')
      .map((part) => part.trim().split('='))
      .filter(([key, value]) => key && value)
  );
  const expected = crypto
    .createHmac('sha256', secret)
    .update(`${parts.t}.${rawBody}`)
    .digest('hex');
  if (parts.v1 !== expected) throw new SignatureError('invalid signature');

  if (event.type !== 'payment.succeeded') return { ok: true, ignored: true };
  if (seenEventIds.has(event.id)) return { ok: true, duplicate: true };

  await reserveInventory(
    {
      orderId: event.data.order_id,
      sku: event.data.sku,
      quantity: event.data.quantity,
      amount: event.data.amount ?? 0,
    },
    context
  );
  seenEventIds.add(event.id);
  return { ok: true };
}
