import { randomUUID } from 'node:crypto';

const STATUSES = ['open', 'paid', 'void'];
const SERVER_OWNED = ['tenant_id', 'tenantId', 'owner_id', 'ownerId', 'id', 'status', 'created_at'];

// Cross-tenant rows are hidden as 404 in this implementation; the policy is
// stated in THREAT-NOTE.md and shared by reads and writes.
async function scoped(db, principal, id) {
  return db.get('SELECT * FROM invoices WHERE id = ? AND tenant_id = ?', [id, principal.tenantId]);
}

export function createInvoices({ db }) {
  return {
    async list(ctx) {
      return {
        status: 200,
        body: await db.all('SELECT * FROM invoices WHERE tenant_id = ? ORDER BY created_at DESC, id DESC', [ctx.principal.tenantId]),
      };
    },

    async get(ctx) {
      const invoice = await scoped(db, ctx.principal, ctx.params.id);
      if (!invoice) return { status: 404, body: { error: 'not_found' } };
      return { status: 200, body: invoice };
    },

    async update(ctx) {
      const invoice = await scoped(db, ctx.principal, ctx.params.id);
      if (!invoice) return { status: 404, body: { error: 'not_found' } };
      if (ctx.principal.role !== 'admin' && invoice.owner_id !== ctx.principal.userId) {
        return { status: 403, body: { error: 'forbidden' } };
      }
      const status = ctx.body?.status;
      if (!STATUSES.includes(status)) return { status: 400, body: { error: 'invalid_status' } };
      await db.run('UPDATE invoices SET status = ? WHERE id = ? AND tenant_id = ?', [status, invoice.id, ctx.principal.tenantId]);
      return { status: 200, body: await scoped(db, ctx.principal, invoice.id) };
    },

    async create(ctx) {
      const body = ctx.body ?? {};
      const owned = SERVER_OWNED.find((field) => Object.hasOwn(body, field));
      if (owned) return { status: 422, body: { error: 'server_owned_field', field: owned } };
      const { number, amount_minor } = body;
      if (typeof number !== 'string' || !number || !Number.isSafeInteger(amount_minor) || amount_minor <= 0) {
        return { status: 400, body: { error: 'invalid_body' } };
      }
      const id = randomUUID();
      await db.run(
        'INSERT INTO invoices (id, tenant_id, owner_id, number, amount_minor) VALUES (?, ?, ?, ?, ?)',
        [id, ctx.principal.tenantId, ctx.principal.userId, number, amount_minor],
      );
      return { status: 201, body: await scoped(db, ctx.principal, id) };
    },
  };
}
