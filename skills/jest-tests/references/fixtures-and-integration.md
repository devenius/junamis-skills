# Fixtures, lifecycle and in-process integration

## Lifecycle

```
beforeAll(async () => { db = await start() })
beforeEach(async () => { await db.seed(uniqueUser()) })
afterEach(async () => { await db.cleanup() })
afterAll(async () => { await db.close() })
```

- `beforeAll` is for expensive, read-only setup (a server, a connection).
- `beforeEach` is for mutable state that each test owns.
- `afterEach`/`afterAll` close what was opened, in reverse order.
- A `beforeAll` database mutated by tests creates order dependence. Prefer per-test data.

## Isolation

- Each test owns its rows, files and ids (unique prefixes or transactions).
- Roll back a transaction per test where the database supports it; otherwise delete by unique key.
- Reset module singletons (`jest.resetModules`) and restore mocks.
- Randomized order (`--randomize`) and `--runInBand` expose leaks.

## In-process integration

Jest can test a real boundary without containers:

- **HTTP handlers**: start the app on an ephemeral port (`listen(0)`) and drive it with `supertest` or `fetch`, or call the handler directly with a request object.
- **Database**: an isolated test database (not production), migrations applied once, a transaction or unique data per test.
- **Queues/brokers**: an in-memory or embedded implementation for unit-ish integration; real containers belong to `testing-integration`.

```
const app = createApp()
const server = app.listen(0)
const port = server.address().port
afterAll(() => server.close())
```

Close the server and any pool; otherwise Jest warns about open handles and CI hangs.

## When to escalate

Use `testing-integration` when the test needs real containers, brokers, network services or cross-service behaviour. Keep Jest for the in-process boundary it can actually observe.

## Data safety

- Never point fixtures at production or shared staging.
- Synthesize data; if real data shape matters, anonymize it.
- Keep secrets out of fixtures and snapshots; read them from the CI environment only when necessary.
- Clean up on failure too (use `afterEach`/`afterAll`, and transactions).

## Evidence

Report the boundary tested (in-process handler, real DB row), the cleanup method, the command, and what remains for a real end-to-end test.
