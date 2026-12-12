import http from 'node:http';
import { pathToFileURL } from 'node:url';
import { openDatabase, seedInventory } from './lib/db.js';
import { InventoryConflictError, InventoryService, ReservationStateError } from './modules/inventory/service.js';
import { SignatureError } from './lib/webhook-auth.js';
import { handlePaymentWebhook } from './subscribers/payment-webhook.js';

export function createContext(options = {}) {
  const db = options.db ?? openDatabase();
  return {
    db,
    inventory: options.inventory ?? new InventoryService(db),
    payments: options.payments ?? {
      async authorize(input) {
        return { authorized: true, reference: `local_${input.orderId}` };
      },
    },
    webhookSecret: options.webhookSecret ?? process.env.WEBHOOK_SECRET,
  };
}

function sendJson(res, status, body) {
  res.writeHead(status, { 'content-type': 'application/json' });
  res.end(JSON.stringify(body));
}

function statusFor(error) {
  if (error instanceof SignatureError) return 401;
  if (error instanceof InventoryConflictError) return 409;
  if (error instanceof ReservationStateError || error instanceof SyntaxError) return 400;
  return 500;
}

export function createServer(context = createContext()) {
  return http.createServer(async (req, res) => {
    if (req.method === 'GET' && req.url === '/health') {
      return sendJson(res, 200, { ok: true });
    }
    if (req.method === 'POST' && req.url === '/webhooks/payment') {
      let rawBody = '';
      for await (const chunk of req) rawBody += chunk;
      try {
        return sendJson(
          res,
          200,
          await handlePaymentWebhook({ rawBody, headers: req.headers, context })
        );
      } catch (error) {
        return sendJson(res, statusFor(error), { ok: false, error: error.name });
      }
    }
    return sendJson(res, 404, { ok: false, error: 'not_found' });
  });
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isMain) {
  const context = createContext();
  if (!context.inventory.getLevel('sku_tshirt')) seedInventory(context.db, 'sku_tshirt', 5);
  if (!context.inventory.getLevel('sku_mug')) seedInventory(context.db, 'sku_mug', 3);
  const port = Number(process.env.PORT || 9000);
  createServer(context).listen(port, '127.0.0.1', () => {
    console.log(`shop-core listening on http://127.0.0.1:${port}`);
  });
}
