# Isolation: contexts, fixtures and parallel data

## The three boundaries

| Boundary | Lifetime | Shared? | What leaks if misused |
|---|---|---|---|
| Browser | Worker (or run) | Across tests in a worker | Less common; heavy but mostly clean |
| Context | Test by default | Within a test | Cookies, storage, routes, permissions |
| Page | Test by default | Within a test | Tabs, dialogs, navigation state |

Playwright creates a fresh context per test by default. That is what makes parallel execution safe at the browser level. It does not isolate the application, database or test accounts.

## Fixtures

```ts
import { test as base } from '@playwright/test';

type Fixtures = { order: { id: string } };

export const test = base.extend<Fixtures>({
  order: async ({ request }, use) => {
    const res = await request.post('/api/orders', { data: { sku: 'TEST-1' } });
    const order = await res.json();
    await use(order);
    await request.delete(`/api/orders/${order.id}`);
  },
});
```

- Test-scoped by default; cleanup after `use()`.
- `{ scope: 'worker' }` shares across tests in a worker. Use for a server, a read-only client, or a pool; never for mutable per-test data.
- `auto: true` runs without being requested; reserve for invariants such as console-error capture.
- Option fixtures `[value, { option: true }]` let a project or file override a value with `test.use`.
- Fixture dependencies form a graph; a failure surfaces at the fixture, not twelve tests later.

Prefer fixtures over `beforeEach` globals: they are typed, composable and clean up correctly.

## Parallelism

- `fullyParallel: true` runs tests within a file in parallel.
- `workers` should match CPU, memory and the app/database capacity. Too many workers cause timeouts that look like product bugs.
- `test.describe.configure({ mode: 'serial' })` only for tests that truly depend on order; it hides failures and slows the run.
- Sharding splits tests across machines; it does not isolate the shared environment.

## Data isolation

Browser isolation does not isolate data. Every worker touching the same user, tenant or row creates collisions.

- Unique per run and worker: emails, slugs, business keys.
- A pool of pre-created users rather than one shared admin.
- Create through an API or seed, not through setup UI.
- Clean up only what the run created, in dependency order, or use disposable tenants.
- Feature flags set explicitly per run; a shared environment flag change invalidates results.

## Common mistakes

| Mistake | Symptom | Fix |
|---|---|---|
| Sharing `page` across tests | Order-dependent pass/fail | Fresh page per test |
| Worker-scoped mutable account | Random permission failures | Per-worker user or read-only scope |
| Seeded demo tenant | Parallel tests overwrite each other | Run-scoped tenant |
| Serial mode to hide races | Slow, opaque failures | Fix data isolation |
| Global `beforeAll` login | Expiry mid-suite | Setup project or per-worker login |
| Route handler on a worker context | Stub leaks into later tests | Test-scoped context |

## Verification

Run the suite with the CI worker count, not just one worker. Repeat a suspicious test with `--repeat-each`. If it fails only in parallel, suspect data and shared state before locators.
