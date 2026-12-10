'use client';

import { useRef, useState } from 'react';
import type { CheckoutResult } from '../app/checkout/actions';

type CheckoutFormProps = {
  action: (formData: FormData) => Promise<CheckoutResult>;
  tenantId: string;
  productId: string;
  priceCents: number;
};

export function CheckoutForm({ action, tenantId, productId, priceCents }: CheckoutFormProps) {
  const [result, setResult] = useState<CheckoutResult | null>(null);
  const [pending, setPending] = useState(false);
  const idempotencyKey = useRef<string | null>(null);

  async function handleAction(formData: FormData) {
    idempotencyKey.current ??= crypto.randomUUID();
    formData.set('idempotencyKey', idempotencyKey.current);
    setPending(true);
    try {
      setResult(await action(formData));
    } finally {
      setPending(false);
    }
  }

  return (
    <form action={handleAction}>
      <input type="hidden" name="tenantId" value={tenantId} />
      <input type="hidden" name="productId" value={productId} />
      <input type="hidden" name="priceCents" value={priceCents} />
      <label>
        Quantity{' '}
        <input name="quantity" type="number" min={1} max={10} defaultValue={1} required />
      </label>
      <button type="submit" disabled={pending}>
        {pending ? 'Placing order...' : 'Place order'}
      </button>
      {result ? (
        result.status === 200 ? (
          <p role="status">Order {result.orderId} placed.</p>
        ) : (
          <p role="alert">{result.error}</p>
        )
      ) : null}
    </form>
  );
}
