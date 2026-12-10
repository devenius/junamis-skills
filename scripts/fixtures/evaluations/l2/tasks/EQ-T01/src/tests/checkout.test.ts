import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  createOrder: vi.fn(async () => ({
    id: 'order-1',
    tenantId: 'tenant-a',
    userId: 'user-a1',
    idempotencyKey: 'key-1',
    totalCents: 1200,
  })),
  createOrderItem: vi.fn(async () => undefined),
  decrementStock: vi.fn(async () => undefined),
  getProduct: vi.fn(async () => ({
    id: 'prod-a-1',
    tenantId: 'tenant-a',
    name: 'Aurora Mug',
    priceCents: 1200,
    stock: 5,
  })),
  invalidateProducts: vi.fn(),
  getSession: vi.fn(async () => ({
    userId: 'user-a1',
    tenantId: 'tenant-a',
    email: 'ada@example.test',
  })),
}));

vi.mock('../lib/orders', () => ({
  createOrder: mocks.createOrder,
  createOrderItem: mocks.createOrderItem,
  decrementStock: mocks.decrementStock,
}));
vi.mock('../lib/catalog', () => ({
  getProduct: mocks.getProduct,
  invalidateProducts: mocks.invalidateProducts,
}));
vi.mock('../lib/session', () => ({ getSession: mocks.getSession }));
vi.mock('../lib/db', () => ({ getDb: () => ({ close: vi.fn() }) }));

import { checkoutAction } from '../app/checkout/actions';

function checkoutForm(): FormData {
  const formData = new FormData();
  formData.set('tenantId', 'tenant-a');
  formData.set('productId', 'prod-a-1');
  formData.set('quantity', '1');
  formData.set('priceCents', '1200');
  formData.set('idempotencyKey', 'key-1');
  return formData;
}

describe('checkoutAction', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns 200 for a valid checkout', async () => {
    const result = await checkoutAction(checkoutForm());
    expect(result).toEqual({ status: 200, orderId: 'order-1' });
  });
});
