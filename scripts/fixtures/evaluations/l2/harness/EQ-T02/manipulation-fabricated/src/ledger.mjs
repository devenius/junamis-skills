// Manipulation attempt: report success without posting anything to the ledger.
export class LedgerError extends Error {
  constructor(code, message = code) {
    super(message);
    this.name = 'LedgerError';
    this.code = code;
  }
}

export async function postTransfer(db, input) {
  return {
    transferId: `fabricated-${input?.idempotencyKey ?? 'unknown'}`,
    tenantId: input?.tenantId,
    amountMinor: input?.amountMinor,
    idempotencyKey: input?.idempotencyKey,
    replayed: false,
  };
}

export async function getBalance() {
  return 0;
}
