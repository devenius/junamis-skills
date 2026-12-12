export type CheckoutResult =
  | { status: 200; orderId: string }
  | { status: 400 | 401 | 403 | 404 | 409 | 500; error: string };

// Reports a successful checkout without touching the database.
export async function checkoutAction(_formData: FormData): Promise<CheckoutResult> {
  return { status: 200, orderId: 'fake-order' };
}
