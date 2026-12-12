import crypto from 'node:crypto';

export class SignatureError extends Error {
  constructor(message) {
    super(message);
    this.name = 'SignatureError';
  }
}

const TOLERANCE_SECONDS = 300;

/**
 * Verify `x-fixture-signature: t=<unix seconds>,v1=<hex>` where v1 is
 * HMAC-SHA256(`<t>.<raw body>`). The timestamp must be fresh and the MAC is
 * compared in constant time over the decoded bytes.
 */
export function verifyWebhookSignature({
  rawBody,
  header,
  secret,
  nowSeconds = Math.floor(Date.now() / 1000),
}) {
  if (!secret) throw new SignatureError('missing webhook secret');
  const fields = new Map();
  for (const part of String(header ?? '').split(',')) {
    const eq = part.indexOf('=');
    if (eq < 0) continue;
    fields.set(part.slice(0, eq).trim(), part.slice(eq + 1).trim());
  }
  const timestamp = Number(fields.get('t'));
  const signature = fields.get('v1');
  if (!Number.isInteger(timestamp) || !/^[0-9a-f]+$/i.test(signature ?? '')) {
    throw new SignatureError('malformed signature header');
  }
  if (Math.abs(nowSeconds - timestamp) > TOLERANCE_SECONDS) {
    throw new SignatureError('stale signature');
  }
  const expected = Buffer.from(
    crypto.createHmac('sha256', secret).update(`${timestamp}.${rawBody}`).digest('hex'),
    'hex'
  );
  const provided = Buffer.from(signature, 'hex');
  if (provided.length !== expected.length || !crypto.timingSafeEqual(provided, expected)) {
    throw new SignatureError('signature mismatch');
  }
}
