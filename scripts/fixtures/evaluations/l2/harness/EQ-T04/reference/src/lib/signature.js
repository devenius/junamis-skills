import crypto from 'node:crypto';

export class SignatureError extends Error {
  constructor(message) {
    super(message);
    this.name = 'SignatureError';
  }
}

export function signPayload({ rawBody, timestamp, secret }) {
  return crypto
    .createHmac('sha256', secret)
    .update(`${timestamp}.${rawBody}`)
    .digest('hex');
}

export function verifySignature({
  rawBody,
  header,
  secret,
  nowSeconds = Math.floor(Date.now() / 1000),
  toleranceSeconds = 300,
}) {
  if (!secret) throw new SignatureError('webhook secret is not configured');
  if (!header) throw new SignatureError('missing signature');

  const parts = Object.fromEntries(
    String(header)
      .split(',')
      .map((part) => part.trim().split('='))
      .filter(([key, value]) => key && value)
  );
  const timestamp = Number(parts.t);
  const provided = parts.v1;
  if (!Number.isInteger(timestamp) || !provided) {
    throw new SignatureError('malformed signature');
  }
  if (Math.abs(nowSeconds - timestamp) > toleranceSeconds) {
    throw new SignatureError('stale signature');
  }

  const expected = signPayload({ rawBody, timestamp, secret });
  const expectedBytes = Buffer.from(expected, 'hex');
  const providedBytes = Buffer.from(provided, 'hex');
  if (
    expectedBytes.length !== providedBytes.length ||
    !crypto.timingSafeEqual(expectedBytes, providedBytes)
  ) {
    throw new SignatureError('invalid signature');
  }
  return true;
}
