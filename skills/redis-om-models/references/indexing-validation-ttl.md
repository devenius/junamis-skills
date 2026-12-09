# Indexing, validation and TTL

## When to load this reference

Load when choosing field/index options, deciding where validation lives, or adding expiry to an entity.

## Index field types

| Type | Matches | Use for | Avoid for |
|---|---|---|---|
| TEXT | Tokenized full text, prefixes, fuzzy | Names, descriptions, prose | Ids, enums, exact categories |
| TAG | Exact value from a set, separated by a configured separator | Enums, ids, labels, tenant, tags | Free text, numeric ranges |
| NUMERIC | Equality and ranges | Prices, counts, scores, timestamps | Formatted strings |
| GEO | Radius and distance | Coordinates | Addresses as strings |
| VECTOR | KNN similarity | Embeddings | Any non-vector field |

Options that matter:

- **Sortable** enables `SORTBY`. It costs extra memory; set it only on fields actually sorted.
- **No-index** (the default) is correct for payload fields you only read.
- **Full-text search** on a TAG-like field produces surprising substring matches.
- **Case sensitivity** and **separators** for TAG are index-level; changing them is a rebuild.
- **Weight** and **phonetic** options change ranking; add them only with a relevance test.

Rule: index = a query you intend to run. Keep a list from `redis-om-queries` and mark exactly those fields.

## Validation layers

| Layer | Owns | Examples |
|---|---|---|
| Model | Type, range, length, format, required/optional | price >= 0, email shape, max 20 tags |
| Service | Cross-entity and authorization rules | Tenant owns product; sku unique |
| Redis/index | Uniqueness only if you build it | A TAG lookup before write, or a Lua compare-and-set |
| API boundary | Request schema and error mapping | 400 vs 422, field paths |

Guidance:

- Validate before the write, not on read. A document that cannot be read is an outage.
- Keep the model constraints in one place; duplicating them in the API and the model drifts.
- A uniqueness rule is not free: Redis has no unique constraint. Use a lookup plus a transaction/Function, or accept duplicates and reconcile.
- Validation errors should carry the field path and never echo secrets.

## TTL semantics

- **Whole key:** `EXPIRE`/`PEXPIRE` (client or OM helper such as `model.expire(seconds)` in Python or `repository.expire(key, seconds)` in Node) sets a key-wide expiry. Any write does not clear it unless the command does.
- **Refresh on use:** session-like data calls `EXPIRE` on every read or write. Decide who refreshes and cap the maximum lifetime.
- **Hash field expiry:** Redis 7.4+ supports `HEXPIRE` and friends. Python OM 1.2 checks the server before using it. It is not the same as key TTL; the key is removed when its last field expires.
- **No TTL:** catalog and durable entities. Rely on explicit deletion and retention policy.

TTL and indexes:

- The key expiring removes the document; the index entry is removed as part of expiry processing. Under load or with slow active expiry, a query may briefly return a key that is already gone. Handle a missing key in the result loop.
- An index does not keep a key alive.
- A document with no TTL in a keyspace that uses `allkeys-lru` eviction can be evicted like a cache entry. Use a policy that protects data keys.

## Reconciliation with the deployed index

```bash
redis-cli FT._LIST
redis-cli FT.INFO product-idx
redis-cli TYPE "catalog:product:01H..."
redis-cli TTL "catalog:product:01H..."
redis-cli JSON.GET "catalog:product:01H..." $
```

`FT.INFO` lists fields with their types and attributes. Compare it to the model table. Any difference is drift to fix through `redis-om-migrations`, not by editing a document.

## Testing

- Round-trip each optional and nested field, including null/empty.
- Query each indexed field with a hit and a miss.
- Sort by each sortable field.
- Write an invalid document and assert the exact error.
- Set a one-second TTL, wait, and assert key absence and query absence.
- Write an old-shape document and assert the compatibility outcome.

## Common mistakes

- Indexing every field "just in case", then running out of memory.
- Using TEXT for an id and getting partial matches.
- Forgetting `sortable`, then wondering why order is wrong.
- Assuming a model change updates the index.
- Storing secrets in a document with a broad read ACL.
- Using TTL for workflow state without a refresh owner.
