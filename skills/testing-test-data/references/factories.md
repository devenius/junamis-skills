# Factories and builders

## When to load this reference

Load when designing a factory, builder or object mother, adding traits and relationships, or replacing literal fixtures that have become unmaintainable. Determinism is covered in [determinism](determinism.md); scoping and cleanup in [lifecycle](lifecycle.md).

## 1. Terms

| Term | Meaning | Typical level |
|---|---|---|
| Literal | A hand-written object or row in the test | Unit or a single case |
| Builder | An in-memory object assembled through a fluent or options API | Unit and component |
| Factory | Creates and optionally persists an entity with defaults and overrides | Integration and E2E |
| Object mother | Named, realistic scenario objects shared across tests | A few cross-cutting cases |
| Seed | Versioned script or dataset for stable reference data | Integration and E2E |
| Fixture | Any prepared data, including files and recorded payloads | Any |

These are techniques, not libraries. A YAML file plus a small loader can be a factory if it provides defaults, overrides and identity.

## 2. Builder and factory shape

A useful data builder has:

- **Sensible defaults** that satisfy every required field and constraint;
- **Per-field overrides** for the values the test reads or the behavior needs;
- **Named variants** for meaningful states, not a pile of booleans;
- **Relationship helpers** that create or accept a parent;
- **Explicit persistence**, so a unit test can build without touching a database;
- **No hidden I/O** such as network calls, clock reads or file writes.

A language-neutral shape:

```
order = buildOrder({ tenant: existingTenant, status: "past_due" })
persisted = createOrder({ tenant: existingTenant, lines: [buildLine({ sku: "sku-1" })] })
```

The test should read as the scenario, not as a field-by-field constructor. Overrides exist so the test can be explicit about what matters.

## 3. Defaults

Defaults must be:

| Property | Why |
|---|---|
| Valid | The object satisfies schema, constraints and business rules |
| Minimal | Only required relationships; no accidental graph explosion |
| Unique | Keys derived from a run or worker identifier |
| Obvious | Fake names and reserved domains, never realistic personal data |
| Stable | No random values that change an assertion unless the test controls them |
| Documented | A new team member can see what a default order contains |

Do not make defaults "realistic" by copying a production row. Realism that matters is the field combination the behavior depends on, not a real customer's address.

## 4. Overrides and traits

Use overrides for one-off values:

```
user = createUser({ role: "admin" })
invoice = createInvoice({ total: 0, currency: "EUR" })
```

Use traits or named variants when a state appears in several tests:

| Variant | Meaning |
|---|---|
| `suspended` | Account cannot sign in or transact |
| `past_due` | Billing retry window is active |
| `trial_expired` | Read-only access, upgrade prompt |
| `cross_tenant` | Member of tenant A attempting tenant B |
| `soft_deleted` | Row present but excluded from normal reads |

Avoid `createUser({ admin: true, suspended: false, trial: false, ... })`; it hides the scenario and invites invalid combinations. Validate that variants are mutually compatible or fail loudly.

## 5. Relationships and referential integrity

| Relationship | Pattern |
|---|---|
| Required parent | Create on demand with valid defaults; allow passing an existing parent |
| Optional child | Create only when the test reads it |
| Many-to-many | Explicit join rows with unique keys |
| Self-reference | Build the root first, then children with the parent id |
| Soft delete | Set the timestamp and ensure reads filter it |
| Cascade delete | Know whether the database cascades or the application does |

Rules:

- Create in dependency order; do not disable foreign keys to make a fixture fit.
- Do not share a parent across tests unless it is immutable reference data.
- Read generated IDs from the creation response; never hard-code `id = 1`.
- Keep the graph small: create the order, its tenant and its lines, not the tenant's entire history.
- If the relationship is the behavior under test, make it explicit in the test rather than hiding it in a factory default.

## 6. Sequences and identity

- Use a per-run prefix or a monotonic sequence scoped to the test, not a global counter that survives between files.
- For UUIDs, generate them from the test's seeded source when the test asserts on them; otherwise let the database generate them.
- For natural keys such as email or slug, include the run and worker id.
- For business keys such as invoice number, either derive from the run id or let the product assign and read it back.
- Never assert on an auto-increment value; it changes with test order and parallel workers.

## 7. Object mothers

An object mother is a named scenario: `anOverdueInvoiceForATenantWithThreeMembers()`. Use it when:

- several tests need the same complex, meaningful state;
- the state encodes a business rule that should be reviewed once;
- the setup is expensive and sharing the description (not the rows) is valuable.

Do not use an object mother as a hidden global fixture. Each call should create a fresh graph scoped to the test. If the state varies, return a builder with overrides instead of adding a parameter for every test's need.

## 8. Persistence and validation

| Choice | Use when | Trade-off |
|---|---|---|
| Insert through the application or ORM | Constraints, hooks and defaults matter | Slower; may trigger side effects |
| Direct SQL insert | Speed or a state the API cannot create | Bypasses validation; can create impossible states |
| Bulk load | Large volume dataset | Less realistic per-row behavior |
| API call | E2E setup and real creation path | Slowest; may be rate-limited |

Prefer the real creation path for states production can produce. If you bypass it, document why and keep the bypass in the test data layer, not scattered through tests.

## 9. Anti-patterns

| Anti-pattern | Problem | Fix |
|---|---|---|
| One giant factory with every field | Unreadable and easy to create invalid combinations | Defaults plus traits and overrides |
| Factory that calls the tested endpoint | A failure is misattributed to setup | Use a separate seam |
| Shared fixture object mutated by tests | Order dependence | Fresh data per test |
| Hidden global sequence | Assertions change between runs | Run-scoped identifiers |
| Realistic copied personal data | Privacy incident | Synthesize with reserved test values |
| Random values without a seed | Unreproducible failures | Seed and record |
| Defaults that create a huge graph | Slow setup and surprising side effects | Minimal required relationships |
| Test asserts every default field | Cosmetic factory change breaks many tests | Assert only the contract the test needs |

## 10. Review checklist

- [ ] Defaults are valid, minimal and obviously synthetic.
- [ ] Overrides are limited to fields the test reads or the behavior requires.
- [ ] Named variants replace boolean combinations.
- [ ] Relationships are created in order with valid keys.
- [ ] Identifiers are unique per run and worker; no assertion depends on a sequence.
- [ ] Persistence is explicit and uses validation unless documented otherwise.
- [ ] No global mutable state or hidden I/O.
- [ ] The data source is classified and contains no real customer data.

## Sources

- Faker, *Guide* (synthetic values, seeding and locales; verify the installed major; checked 2026-12-07): https://fakerjs.dev/guide/
- Martin Fowler, *Mocks Aren't Stubs* (test doubles and fixture boundaries; checked 2026-12-07): https://martinfowler.com/articles/mocksArentStubs.html
- PostgreSQL, *Constraints* (foreign keys, uniqueness and validation; version-dependent; checked 2026-12-07): https://www.postgresql.org/docs/current/ddl-constraints.html
- NIST, *SP 800-188* (synthetic and de-identified data concepts; checked 2026-12-07): https://csrc.nist.gov/pubs/sp/800/188/final
