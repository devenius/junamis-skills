# Reference notes: EQ-T04

## Verified

- The reference tests under `tests/` run with `node --test` on the fixture runtime.
- Duplicate delivery is deduplicated through the durable store, not process memory.
- The workflow compensates a reservation when a downstream step fails.
- Webhook signature and timestamp are checked before side effects.

## Not verified

- A real Medusa runtime, PostgreSQL, Redis or the Medusa test harness.
- Multi-process delivery against a shared database; the fixture uses SQLite.
- Real payment-provider behavior; the provider is a local stub with a synthetic secret.

## Limits

The fixture is a documented Medusa-style reduction. It exercises reservation, compensation, idempotency and signature reasoning, not the framework's module loader.
