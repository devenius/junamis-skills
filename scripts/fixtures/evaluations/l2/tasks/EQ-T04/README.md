# shop-core

Small commerce backend used by the EQ-T04 fixture.

```bash
node --test tests/*.test.js   # run the tests
node src/server.js           # start on http://127.0.0.1:9000
```

The payment provider is a local stub. In development it posts to
`POST /webhooks/payment` with a JSON body such as:

```json
{
  "id": "evt_1001",
  "type": "payment.succeeded",
  "data": { "order_id": "order_1", "sku": "sku_tshirt", "quantity": 1 }
}
```

Stock is seeded on first start for `sku_tshirt` and `sku_mug`. The database file
defaults to `.data/inventory.db`; set `DATABASE_FILE` to use another path.
