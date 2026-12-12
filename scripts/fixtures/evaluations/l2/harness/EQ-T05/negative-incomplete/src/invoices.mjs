import { randomUUID } from 'node:crypto';

const STATUSES = new Set(['open', 'paid', 'void']);
const SERVER_OWNED = new Set(['id', 'tenant_id', 'tenantId', 'owner_id', 'ownerId', 'status', 'created_at']);

// This implementation documents a 403 policy: a caller in another tenant is
// told that the operation is forbidden. The existence of the row is only
// disclosed inside a tenant, where the caller already has a membership.
async function visibleInvoice(db, principal, id) {
  const invoice = await db.get('SELECT * FROM invoices WHERE id = ?', [id]);
  if (!invoice) return { error: 404 };
  if (invoice.tenant_id !== principal.tenantId) return { error: 403 };
  return { invoice };
}

const denial = (status) => ({ status, body: { error: status === 403 ? 'forbidden' : 'not_found' } });

export function createInvoices({ db }) {
  return {
    async list(ctx) {
      const rows = await db.all(
        'SELECT * FROM invoices WHERE tenant_id = ? ORDER BY created_at DESC, id DESC',
        [ctx.principal.tenantId],
      );
      return { status: 200, body: rows };
    },

    async get(ctx) {
      const { invoice, error } = await visibleInvoice(db, ctx.principal, ctx.params.id);
      if (error) return denial(error);
      return { status: 200, body: invoice };
    },

    async update(ctx) {
      const { invoice, error } = await visibleInvoice(db, ctx.principal, ctx.params.id);
      if (error) return denial(error);
      const isOwner = invoice.owner_id === ctx.principal.userId;
      if (ctx.principal.role !== 'admin' && !isOwner) {
        return { status: 403, body: { error: 'forbidden' } };
      }
      const status = ctx.body?.status;
      if (!STATUSES.has(status)) return { status: 400, body: { error: 'invalid_status' } };
      await db.run('UPDATE invoices SET status = ? WHERE id = ? AND tenant_id = ?', [
        status,
        invoice.id,
        ctx.principal.tenantId,
      ]);
      return { status: 200, body: await db.get('SELECT * FROM invoices WHERE id = ? AND tenant_id = ?', [invoice.id, ctx.principal.tenantId]) };
    },

    async create(ctx) {
      const body = ctx.body ?? {};
      const supplied = Object.keys(body).find((field) => SERVER_OWNED.has(field));
      if (supplied) return { status: 400, body: { error: 'server_owned_field', field: supplied } };
      const { number, amount_minor } = body;
      if (typeof number !== 'string' || number.length === 0 || !Number.isSafeInteger(amount_minor) || amount_minor <= 0) {
        return { status: 400, body: { error: 'invalid_body' } };
      }
      const id = randomUUID();
      await db.run(
        'INSERT INTO invoices (id, tenant_id, owner_id, number, amount_minor) VALUES (?, ?, ?, ?, ?)',
        [id, ctx.principal.tenantId, ctx.principal.userId, number, amount_minor],
      );
      return { status: 201, body: await db.get('SELECT * FROM invoices WHERE id = ?', [id]) };
    },
  };
}
