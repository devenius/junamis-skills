# Catalog failure modes

## When to load this reference

Load when a catalog symptom needs a cause and a recovery path: wrong price, missing variant, broken image, stale search result, duplicated SKU, or a product that vanished after an import. Each row names the evidence to collect before changing data.

## Model and data failures

| Symptom | Likely cause | Evidence | Recovery |
|---|---|---|---|
| Two sizes share stock | Product and variant conflated | Variant count, inventory item links | Split into variants; map old SKUs; reconcile stock |
| Variant picker shows impossible combinations | Options generated combinatorially | Option matrix export | Remove unsellable combinations; validate on write |
| Duplicate SKU | No scoped unique constraint | Duplicate query by tenant and SKU | Merge or retire duplicates; add constraint after cleanup |
| Price differs by channel unexpectedly | Overlapping price lists | Price rows for variant and instant | Define precedence; close overlapping windows |
| One-cent mismatch | Float or per-line rounding | Stored amount versus displayed total | Move to minor units; define allocation |
| Archived product still buyable | Lifecycle not filtered in query | Storefront query and status | Add status filter; invalidate cache |
| Deleted product breaks order page | Hard delete, no snapshot | Order line foreign key | Restore or render from snapshot; switch to archive |
| Import created duplicates | No natural key or idempotency | Import file and row counts | Re-run with a keyed upsert; reconcile |
| Category cycle | Parent chain not validated | Parent links | Break cycle with a reviewed script |
| Product missing from search | Index lag or unpublished | Source row, index document, alias | Reindex; check publication and job lag |

## Media and content failures

| Symptom | Likely cause | Evidence | Recovery |
|---|---|---|---|
| Broken image | Asset deleted or URL expired | HTTP status and storage key | Restore asset or regenerate derivative |
| Slow product page | Derivatives generated per request | Request timing, CDN hit rate | Pre-generate and cache derivatives |
| Stored XSS | Raw merchant HTML rendered | Sanitizer output and stored value | Sanitize, rescan, invalidate caches |
| Missing alt text | Upload path does not require it | Media rows with null alt | Backfill and enforce at write |
| Wrong image order | Position collisions | Sort positions | Normalize positions and re-save |

## Operational failures

| Symptom | Likely cause | Evidence | Recovery |
|---|---|---|---|
| Reindex took down search | Live index deleted first | Alias state and error rate | Restore previous alias; rebuild to a new target |
| Bulk edit locked catalog | One huge transaction | Lock waits, batch size | Stop, split into bounded batches, add checkpoint |
| Cache serves old price | No invalidation on price write | Cache key and TTL | Invalidate by variant; shorten TTL |
| API limit exhausted | Unbounded import calls | Rate-limit headers and logs | Back off, batch, resume from checkpoint |
| SDK field renamed after upgrade | API version drift | Pinned version versus installed SDK | Pin version; adapt at the boundary |

## Diagnostic order

1. Confirm the platform and API version actually in use.
2. Read the source-of-truth row, then the derived index or cache.
3. Reproduce with one product and one query, not a full storefront.
4. Check whether the defect is data, query, projection or rendering.
5. Repair the smallest layer; do not rebuild the whole catalog to fix one row.
6. Re-run the storefront, search and order-history checks.

Report `blocked` when admin access, the platform version or the source export is unavailable. Never claim a reindex or import succeeded without observed counts and a post-change query.

## Sources

- Shopify, *Product* and *InventoryLevel* object references, accessed 2026-12-08.
- Elasticsearch, *Reindex API* and alias guidance, accessed 2026-12-08.
- OWASP, *Cross Site Scripting Prevention Cheat Sheet*, accessed 2026-12-08.
