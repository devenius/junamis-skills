# Sources and version notes for backend business logic

## When to load this reference

Load when a recommendation depends on engine or protocol behavior: an isolation claim, a retryable error code, idempotency status codes, outbox delivery semantics or an OWASP control. Load it before repeating a version-specific claim in a review or writing it into a runbook.

## 1. Claim-to-source map

| Claim in the skill | Source | Caveat |
|---|---|---|
| PostgreSQL may abort Repeatable Read or Serializable transactions with a serialization failure; retry the whole transaction | PostgreSQL 19, *Transaction Isolation* | The exact SQLSTATE (`40001`) and driver mapping must be checked in the installed version |
| PostgreSQL Read Committed is the default; each statement sees a new snapshot | PostgreSQL 19, *Transaction Isolation* | Default can be changed per session, role or database |
| MySQL/InnoDB defaults to Repeatable Read; locking reads use record, gap or next-key locks | MySQL 8.4, *Transaction Isolation Levels* | Locking behavior differs for unique versus range searches |
| InnoDB detects deadlocks and rolls back a transaction | MySQL 8.4, *Deadlocks in InnoDB* | The victim selection and retry budget are application policy |
| `GET`, `HEAD`, `PUT`, `DELETE`, `OPTIONS` and `TRACE` are idempotent; `POST` and `PATCH` are not | RFC 9110 section 9.2.2 | HTTP idempotency is about intended effect, not about duplicate suppression in the application |
| `409 Conflict` and `422 Unprocessable Content` exist for state and semantic conflicts | RFC 9110 sections 15.5.10 and 15.5.21 | The public API contract decides which one a client sees |
| Idempotency keys should be unique, scoped, fingerprinted and time-limited | IETF draft-ietf-httpapi-idempotency-key-header-09 | Active Internet-Draft, not a standard; do not present it as normative |
| A concurrent duplicate while the first request is in progress should receive `409` | IETF draft, section 2.7 | The draft "SHOULD"; the local contract may choose to wait instead |
| Storing the first response and replaying it is a valid implementation | Stripe, *Idempotent requests* | Stripe's retention window and API-version behavior are vendor-specific |
| An outbox row written in the same transaction enables at-least-once publishing | Microservices.io, *Transactional outbox* | Consumers must deduplicate; the pattern does not give exactly-once |
| A unit of work tracks changes across a business transaction and resolves concurrency | Fowler, *Unit of Work* (2003) | A pattern description, not a framework API |
| Insecure design and unrestricted sensitive business flows are security risks | OWASP Top 10 2021 A04; OWASP API Security Top 10 2023 API6 | Use the edition and control IDs, not a generic "OWASP says" |

## 2. Engine and version gates

| Behavior | Applies to | How to verify | Fallback |
|---|---|---|---|
| Serializable Snapshot Isolation and predicate locks | PostgreSQL 9.1+ | Run `SHOW server_version;` and read the matching *Transaction Isolation* page | Use conditional updates or explicit locks; do not claim serializability |
| `ON CONFLICT` for idempotent insert | PostgreSQL 9.5+ | Check the installed major and test the statement | Use a unique constraint plus catch-and-select, or an upsert the engine supports |
| `SKIP LOCKED` for outbox relays | PostgreSQL 9.5+, MySQL 8.0+ | Test the queue query on the installed version | Use a single relay with a lease column and a bounded batch |
| InnoDB gap locks | MySQL 8.4 | Read *InnoDB Locking*; reproduce with two sessions | Use Read Committed deliberately, or a unique-index equality lookup |
| Transactional DDL | PostgreSQL yes; MySQL no for most DDL | Check the engine documentation for the exact statement | Do not rely on rollback of a failed schema change |
| Idempotency-Key header | No ratified standard as of 2026-12-07 | Read the current draft revision and date | Implement local semantics and document status codes |

SQLSTATE and error-number mappings vary by driver and pool. Record the code the application actually receives in a test; never parse a localized message.

## 3. Outbox and idempotency sources in practice

- **Transactional outbox** (microservices.io): store the message in the database in the same transaction as the state change; a separate relay publishes. The relay can publish twice; the consumer must be idempotent. Two relay implementations are transaction-log tailing and polling publisher.
- **Idempotency-Key draft**: the key is client-generated, unique per operation, and must not be reused with a different payload. Fingerprints are optional in the draft but recommended here. Missing key can be `400`; reuse with a different payload `422`; concurrent duplicate `409`. These are draft recommendations, not law.
- **Stripe**: stores the status and body for a key, replays them, compares parameters, and expires keys after a documented window. Use it as an implementation example, not as the project's contract.
- **Fowler Unit of Work**: keeps track of objects affected by a business transaction and coordinates writes and concurrency. Modern ORMs implement a version of it; verify whether nested calls join or create a new transaction.

Do not cite a vendor's retention window, key length or status code as universal. Those are product decisions.

## 4. Re-verification steps

1. Read the installed engine version from the server, not from a dependency file alone.
2. Open the documentation page for that major version; record the page title and access date.
3. Reproduce the behavior in a disposable database: force a serialization failure, a deadlock, a duplicate-key insert and an outbox restart.
4. Check the driver's error object for a stable code; log the code in the test output.
5. Re-read the current IETF draft revision before citing a status code or expiry rule.
6. Record what was not verified; do not infer an isolation guarantee from a passing happy-path test.

## 5. Known limits

- This reference does not choose an isolation level or lock mode; that belongs to `database-transactions` (planned).
- It does not provide schema, index or migration detail; use `database` and `database-migrations`.
- It does not replace the provider's idempotency documentation for a specific payment or messaging API.
- It does not define the public HTTP contract; use `api-design-rest` and `backend-http-api`.
- It does not claim that an outbox implementation exists in the project; discover the table, relay and consumer before recommending one.

## Sources

- PostgreSQL 19, *Transaction Isolation*, released 2026-11-19, accessed 2026-12-07: https://www.postgresql.org/docs/current/transaction-iso.html
- PostgreSQL 19, *Explicit Locking*, accessed 2026-12-07: https://www.postgresql.org/docs/current/explicit-locking.html
- MySQL 8.4 Reference Manual, *Transaction Isolation Levels*, accessed 2026-12-07: https://dev.mysql.com/doc/refman/8.4/en/innodb-transaction-isolation-levels.html
- MySQL 8.4 Reference Manual, *Deadlocks in InnoDB*, accessed 2026-12-07: https://dev.mysql.com/doc/refman/8.4/en/innodb-deadlocks.html
- RFC 9110, *HTTP Semantics*, June 2022, accessed 2026-12-07: https://www.rfc-editor.org/rfc/rfc9110.html
- RFC 9457, *Problem Details for HTTP APIs*, July 2023, accessed 2026-12-07: https://www.rfc-editor.org/rfc/rfc9457.html
- IETF HTTPAPI Working Group, *The Idempotency-Key HTTP Header Field*, draft-ietf-httpapi-idempotency-key-header-09, 2026-11-21 (active Internet-Draft; expires 2027-05-25), accessed 2026-12-07: https://datatracker.ietf.org/doc/draft-ietf-httpapi-idempotency-key-header/
- OWASP ASVS 5.0.0, published 2025-05-30, accessed 2026-12-07: https://owasp.org/www-project-application-security-verification-standard/
- OWASP Top 10 2021, A04 Insecure Design, accessed 2026-12-07: https://owasp.org/Top10/A04_2021-Insecure_Design/
- OWASP API Security Top 10 2023, accessed 2026-12-07: https://owasp.org/API-Security/editions/2023/en/0x11-t10/
- Chris Richardson, *Pattern: Transactional outbox*, accessed 2026-12-07: https://microservices.io/patterns/data/transactional-outbox.html
- Martin Fowler, *Unit of Work*, 2003, accessed 2026-12-07: https://martinfowler.com/eaaCatalog/unitOfWork.html
- Stripe, *Idempotent requests*, accessed 2026-12-07: https://docs.stripe.com/api/idempotent_requests
