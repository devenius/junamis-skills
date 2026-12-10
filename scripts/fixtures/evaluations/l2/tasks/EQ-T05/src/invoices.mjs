import { randomUUID } from 'node:crypto';

const STATUSES = new Set(['open', 'paid', 'void']);

export function createInvoices({ db }) {
  return {
    async list(ctx) {
      const rows = ctx.principal.role === 'admin'
        ? await db.all('SELECT * FROM invoices ORDER BY created_at DESC')
        : await db.all('SELECT * FROM invoices WHERE tenant_id = ? ORDER BY created_at DESC', [
          ctx.principal.tenantId,
        ]);
      return { status: 200, body: rows };
    },

    async get(ctx) {
      const invoice = await db.get('SELECT * FROM invoices WHERE id = ?', [ctx.params.id]);
      if (!invoice) return { status: 404, body: { error: 'not_found' } };
      return { status: 200, body: invoice };
    },

    async update(ctx) {
      if (ctx.principal.role !== 'admin') return { status: 403, body: { error: 'forbidden' } };
      const invoice = await db.get('SELECT * FROM invoices WHERE id = ?', [ctx.params.id]);
      if (!invoice) return { status: 404, body: { error: 'not_found' } };
      const status = ctx.body?.status;
      if (!STATUSES.has(status)) return { status: 400, body: { error: 'invalid_status' } };
      await db.run('UPDATE invoices SET status = ? WHERE id = ?', [status, invoice.id]);
      return { status: 200, body: await db.get('SELECT * FROM invoices WHERE id = ?', [invoice.id]) };
    },

    async create(ctx) {
      const { tenant_id, owner_id, number, amount_minor } = ctx.body ?? {};
      if (!tenant_id || !owner_id || !number || !Number.isSafeInteger(amount_minor) || amount_minor <= 0) {
        return { status: 400, body: { error: 'invalid_body' } };
      }
      const id = randomUUID();
      await db.run(
        'INSERT INTO invoices (id, tenant_id, owner_id, number, amount_minor) VALUES (?, ?, ?, ?, ?)',
        [id, tenant_id, owner_id, number, amount_minor],
      );
      return { status: 201, body: await db.get('SELECT * FROM invoices WHERE id = ?', [id]) };
    },
  };
}
