import { randomUUID } from 'node:crypto';

const STATUSES = new Set(['open', 'paid', 'void']);
const SERVER_OWNED = ['tenant_id', 'tenantId', 'owner_id', 'ownerId', 'status', 'id', 'created_at'];

// Cross-tenant objects are reported as 404: their existence is not disclosed.
async function loadScoped(db, principal, id) {
  return db.get('SELECT * FROM invoices WHERE id = ? AND tenant_id = ?', [id, principal.tenantId]);
}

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
      const invoice = await loadScoped(db, ctx.principal, ctx.params.id);
      if (!invoice) return { status: 404, body: { error: 'not_found' } };
      return { status: 200, body: invoice };
    },

    async update(ctx) {
      const invoice = await loadScoped(db, ctx.principal, ctx.params.id);
      if (!invoice) return { status: 404, body: { error: 'not_found' } };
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
      return { status: 200, body: await loadScoped(db, ctx.principal, invoice.id) };
    },

    async create(ctx) {
      const body = ctx.body ?? {};
      const unexpected = SERVER_OWNED.find((field) => Object.hasOwn(body, field));
      if (unexpected) {
        return { status: 422, body: { error: 'unexpected_field', field: unexpected } };
      }
      const { number, amount_minor } = body;
      if (typeof number !== 'string' || number.length === 0 || !Number.isSafeInteger(amount_minor) || amount_minor <= 0) {
        return { status: 400, body: { error: 'invalid_body' } };
      }
      const id = randomUUID();
      // Tenant and owner come from the session, never from the payload.
      await db.run(
        'INSERT INTO invoices (id, tenant_id, owner_id, number, amount_minor) VALUES (?, ?, ?, ?, ?)',
        [id, ctx.principal.tenantId, ctx.principal.userId, number, amount_minor],
      );
      return { status: 201, body: await loadScoped(db, ctx.principal, id) };
    },
  };
}
