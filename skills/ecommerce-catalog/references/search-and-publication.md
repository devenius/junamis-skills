# Search and publication

## When to load this reference

Load when defining which catalog fields are searchable, adding facets or filters, designing a reindex, or changing channel and market publication. Load it before promising a freshness target or a search relevance change.

## Index contract

Treat the search index as a derived projection. Name the source-of-truth tables and the fields copied into the index.

| Field class | Examples | Facet | Sort | Notes |
|---|---|---|---|---|
| Identity | product ID, variant ID, handle | No | No | Stable; used for dedupe |
| Text | title, description, tags | Some | No | Analyzer and locale matter |
| Taxonomy | category path, product type, vendor | Yes | Yes | Normalize before indexing |
| Commerce | price bucket, currency, availability | Yes | Yes | Availability is time-sensitive |
| Variant | SKU, option values, size, colour | Yes | Some | One document per product or variant, decided once |
| Channel | publication IDs, market | Yes | No | Never leak unpublished products |

Decide the document granularity first: product-level documents simplify display but complicate variant-level availability; variant-level documents improve filtering but need grouping at query time.

## Publication model

- A product can be visible on one channel and hidden on another. Model publication explicitly instead of overloading a single `active` flag.
- Scheduled publication needs a stored timestamp and a job that flips visibility, plus a read-time guard in case the job is late.
- Archived means retained for history and support, not purchasable. A storefront query must filter it out; an order-history query must still resolve it.
- A product with no purchasable variant is not a valid published listing. Validate at publish time.

## Reindex procedure

1. Build a new index or a new alias target from the source of truth.
2. Record document counts per status, channel and category.
3. Compare sampled documents against source rows: title, price, category, availability.
4. Switch the read alias atomically.
5. Keep the previous index for rollback until the freshness window passes.
6. Monitor query error rate and zero-result rate after the switch.

Never delete the live index before the new one is queryable. Never treat the index as the only copy of a catalog field.

## Attribute hygiene

- Normalize case, whitespace and diacritics consistently at index time.
- Keep a controlled vocabulary for colour, size and material when facets must be stable.
- Do not index internal cost, supplier, margin or unpublished market prices.
- Add synonyms and stop words as reviewed configuration, not ad hoc query rewriting.
- Version the analyzer and mapping; a mapping change is a rebuild, not an in-place edit.

## Freshness and failure

| Signal | Target | Action when breached |
|---|---|---|
| Publish-to-visible | Documented per channel | Check job lag and alias |
| Archive-to-hidden | Near real time | Add a read-time status filter |
| Price change-to-index | Within the pricing SLA | Prefer reading price at query time for checkout-adjacent surfaces |
| Zero-result rate | Baseline plus tolerance | Inspect analyzer and mapping |
| Index document count | Expected range | Stop the switch and rebuild |

## Sources

- Shopify, *Product* object and its query filters, accessed 2026-12-08.
- Elasticsearch, *Reindex documents*, accessed 2026-12-08.
- Schema.org, *Product* and *Offer* vocabulary, accessed 2026-12-08.
