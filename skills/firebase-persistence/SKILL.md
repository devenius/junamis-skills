---
name: firebase-persistence
description: Model, query and operate Firestore or Realtime Database data in a Firebase app. Use when choosing between Firestore and Realtime Database, shaping collections and documents, writing security rules, designing compound queries and composite indexes, using transactions or batched writes, or reasoning about offline persistence, cache behavior and read/write cost.
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: firebase
  category: data-persistence
  kind: capability
---

# Firebase persistence and data modelling

## Purpose and activation

Use this skill when the task is about stored data in a Firebase project:
schema and document shape, rules that protect it, queries and indexes,
atomic writes, offline behavior or the cost model. It activates for Firestore
and Realtime Database design and review, not for mere SDK installation.

The outcome is a data shape that supports the real queries, rules that enforce
the same access model as the app, indexes that exist before the client needs
them, and a stated offline and cost tradeoff.

## When not to use

- Provider, token, claim or session policy: `firebase-auth`.
- Project registration, SDK init, emulator wiring or deploy order: `firebase`
  or `firebase-operations`.
- General database theory or portable SQL modelling: `database`,
  `database-modeling`, `database-transactions`.
- File/object layout and delivery: `object-storage`.

## Project discovery

1. Identify the database in use (Firestore Native, Firestore in Datastore
   mode, or Realtime Database), its edition and location, and whether the
   choice is already fixed by existing data.
2. Read `firebase.json`, `firestore.rules`, `storage.rules`,
   `database.rules.json` and `firestore.indexes.json`.
3. Record SDK versions from the lock file. At the 2026-12-08 check the web
   `firebase` package is 13.4.0, bundling `@firebase/firestore` 4.20.0, and
   `firebase-admin` is 14.6.0; older projects may use the namespaced API.
4. Enumerate every query the app runs (collection, filters, order, limit,
   pagination) and every write path. Indexes and rules exist to serve these.
5. Record document size, hot documents, retention and expected read/write
   volume, then the acceptance criteria (query served, denied cross-tenant
   read, offline write reconciled).

## Workflow

1. **Choose the database deliberately.** Firestore is the default for new work:
   richer queries, compound filters, collection groups and multi-region
   scaling. Realtime Database suits low-latency synchronized trees and simple
   hierarchical data. If data already exists, model for the database you have.
2. **Model for the queries.** Denormalize what the screen reads, keep documents
   bounded, and avoid unbounded arrays or ever-growing documents. Split hot
   fields from cold ones; a document is capped at 1 MiB.
3. **Name the access model.** For each collection or path list who reads,
   who writes and which fields they may change. That becomes both rules and
   tests.
4. **Write deny-by-default rules.** Use `rules_version = '2';` when collection
   group queries are needed. Match the real path, compare
   `request.auth.uid` to an owner field, check tenant claims, and validate
   `request.resource.data` on create and update. Handle `read`, `list`,
   `create`, `update` and `delete` separately.
5. **Design queries and indexes.** Simple single-field indexes are automatic.
   Compound queries with a range plus equality, or multiple orderings, need
   composite indexes in `firestore.indexes.json`. Deploy indexes before the
   client release. Watch denormalized equality filters and pagination cursors.
6. **Choose the atomic primitive.** Use a transaction when a write depends on
   a read value; it retries on contention and fails offline. Use a batched
   write when several writes must commit together without reads; it works
   offline. Both are limited to 500 writes and are validated by rules.
7. **Decide offline policy.** Android and Apple enable persistence by default;
   the web is memory-only unless you configure `persistentLocalCache` (Chrome,
   Safari and Firefox support persistence). Server SDKs have no offline
   persistence. Clear or bound the cache for sensitive data.
8. **Measure and report.** Use the usage dashboard and query counts, not
   intuition. State what was tested and what was not.

## Correctness, security and operations

- **Document and request limits.** 1 MiB per document, 10 MiB per API request,
  500 field transformations per document per commit, 270-second transaction
  limit with 60-second idle expiry, 40,000 index entries per document.
- **Rules limits.** 10 `get()`/`exists()`/`getAfter()` calls per
  single-document or query request, 20 for multi-document reads, transactions
  and batches; ruleset source is capped at 256 KB and the compiled ruleset at
  250 KB. Exceeding them denies the request.
- **Offline semantics.** Writes queue; listeners may serve cache. Check
  `snapshot.metadata.fromCache` and use `includeMetadataChanges` when the
  distinction matters. Last write wins on reconnect for the same document.
- **Transactions can re-run.** Never mutate application state inside the
  transaction function; return values instead.
- **Cost.** Firestore bills per document read, write, delete and storage;
  free quota is 50,000 reads, 20,000 writes, 20,000 deletes per day, 1 GiB
  stored and 10 GiB/month outbound. Large list queries and rules `get()` calls
  both cost reads. Realtime Database bills bandwidth and storage differently.
- **Rules are not filters.** A query must be provably allowed by the rules for
  the whole result set, or it is rejected rather than filtered.
- **Server SDKs bypass rules.** Test rules with client SDKs in the emulator.
- **Destructive changes.** Migrations, deletes and index removal need backup
  and a rollback plan; never run them against production data to "see".

## Failure modes and recovery

| Symptom | Likely cause | Detection | Recovery |
|---|---|---|---|
| Query works locally, fails deployed | Missing composite index | Error with console link, index diff | Deploy `firestore.indexes.json` first |
| Query denied despite valid data | Rules cannot prove the query | Emulator test with the exact query | Reshape query or add a rule-safe field |
| Write denied on update | `request.resource.data` validation too broad | Rules test per operation | Separate create/update, validate changed fields |
| Rules slow or deny | Too many `get()` calls | Count access calls | Denormalize or restructure |
| Offline changes lost | Wrong doc overwritten on reconnect | Reproduce with two clients | Use transaction or server timestamp |
| Runaway bill | Unbounded listeners or list queries | Usage dashboard | Bound queries, cache, add budget alerts |
| Transaction fails offline | Client transactions need network | Offline test | Queue a batch or retry when online |

Do not delete collections, drop indexes or relax rules on production without a
backup and approval. If the database edition, location or ownership is unclear,
stop and report the blocker.

## Verification and completion criteria

- Every app query runs against the emulator and, where relevant, a staging
  project with its indexes deployed.
- Rules tests assert allowed owner/tenant access and denied cross-user,
  cross-tenant and unauthenticated access for read, list and write.
- Transactions and batches are tested for retry, offline and failure paths.
- Offline behavior is observed with the network disabled, not assumed.
- Index file matches the queries; unused indexes are identified.
- Cost-sensitive queries are measured, not estimated.
- Every referenced `references/` file exists.

Complete when the data shape, access model, queries, indexes and offline
policy are named, with evidence and remaining cost or consistency risk.

## Related first-party skills

- `firebase` - project, SDK and emulator setup.
- `firebase-auth` - identity, claims and the auth side of rules.
- `firebase-operations` - deployment, quotas and monitoring.
- `database`, `database-modeling`, `database-transactions` - portable theory.
- `database-security` - access-control threat modelling.
- `object-storage` - files that should not live in the database.
- `mobile-data` - client-side caching on devices.

## External recommendations

None. Official Firebase documentation defines the product behavior; no
optional external skill applies.

## Sources

Checked 2026-12-08: Firestore security rules, indexing, transactions,
offline persistence and quota documentation; Firebase SDK versions from npm
(`firebase` 13.4.0 with `@firebase/firestore` 4.20.0, `firebase-admin` 14.6.0).
Exact URLs are in `references/sources.md`.

## Reference map

- `references/modeling.md` - Firestore vs Realtime Database, document shape and
  denormalization. Load when designing data.
- `references/queries-and-indexes.md` - query patterns, composite indexes and
  pagination. Load when a query is slow, failing or new.
- `references/offline-and-transactions.md` - cache, persistence, transactions
  and batches. Load for consistency or offline questions.
- `references/failure-modes.md` - diagnostics and recovery. Load when data,
  rules or cost behavior is wrong.
- `references/sources.md` - versions, URLs and check dates.
