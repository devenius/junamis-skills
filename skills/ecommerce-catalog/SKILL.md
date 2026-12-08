---
name: ecommerce-catalog
description: "Use when modelling or changing an online catalog: products, variants, options, categories, media, search attributes, price presentation and publication lifecycle. Covers variant matrices, stable identifiers, option constraints, taxonomy, media handling, indexable attributes, draft-to-archive transitions and channel publication, with discovery of the commerce platform, API version and SDK before any schema or API change."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: ecommerce
  category: product-integrations
  kind: capability
---

# Ecommerce catalog

## Purpose and activation

Produce a catalog model and change plan in which every purchasable unit is identifiable, priceable, searchable and publishable, and in which historical orders still resolve after the catalog moves on.

Activate when:

- products, variants, options or SKUs need to be modelled or migrated;
- a variant matrix is ambiguous, duplicated or unbounded;
- categories, collections or a product taxonomy need structure;
- media, alt text or asset variants must be attached to products;
- search attributes, filters or facets must be derived from catalog data;
- a product lifecycle (draft, active, archived) or channel publication rule is missing;
- prices differ by market, currency, channel or customer group;
- an import, bulk edit or reindex touches live catalog rows.

The task belongs here when the question is **what a product is and how it is represented**. It does not belong here when the question is how a cart totals, how an order captures payment, or how stock is allocated.

## When not to use

| Concern | Use instead |
|---|---|
| Cart lines, discounts, tax estimation and totals | `ecommerce-cart`; this skill supplies price and product data |
| Order snapshots, payment state and refunds | `ecommerce-orders`; the order must not read live catalog rows |
| Inventory allocation, shipment and returns | `ecommerce-fulfillment` |
| Back-office permissions, bulk edit approvals and audit | `ecommerce-admin` |
| Search engine selection, indexing infrastructure and relevance tuning | `search` (planned); this skill defines the attributes |
| Provider SDK mechanics, Checkout or payment methods | `payments` (planned) |
| Schema, constraints and migration sequencing | `database`, `database-migrations` |
| Admin UI components and accessibility | `frontend-*` |

## Project discovery

Establish these before proposing a model or calling an API. Record unknowns.

| Area | Evidence to collect |
|---|---|
| Platform | Shopify, Medusa, Saleor, commercetools, custom or another system. Name it. |
| API and SDK | Admin API version, GraphQL or REST, server SDK and client library versions. |
| Storage | Database engine, catalog tables, variant and option tables, price tables, media storage. |
| Identity | How product, variant and SKU IDs are generated; whether they are stable and globally unique. |
| Options | Existing option names, value ordering, variant limit, and whether option values are shared or inline. |
| Pricing | Currency set, minor-unit convention, price lists, compare-at prices, market or channel pricing. |
| Categories | Category tree, collections, tags, vendor/type fields and taxonomy source. |
| Media | Object storage, CDN, allowed formats, alt-text rules, image-derivative generation. |
| Search | Index engine, indexed fields, facet definitions, reindex procedure and freshness target. |
| Channels | Sales channels, markets, locales, publication states and scheduled publication. |
| Lifecycle | Draft, active, archived and deleted semantics; soft delete; URL and slug reuse. |
| Acceptance | The catalog query, storefront page, import or migration that proves completion. |

Version gate: catalog APIs change shape between platform versions. A Shopify Admin API version, a Medusa module version and a custom schema do not share field names, mutation names or limits. Read the pinned version's reference before naming an operation.

## Workflow

1. **State the catalog outcome.** One sentence: which shopper or operator must find, configure and buy which product, with which failure behavior.
2. **Separate product from purchasable unit.** Model the product as the presentation and merchandising concept; model the variant as the unit that carries SKU, price, option values, dimensions and inventory identity.
3. **Bound the variant matrix.** List option axes and values, reject combinations that cannot be sold, and cap the number of variants per product using a documented operational limit. Do not let a combinatorial option set multiply rows silently.
4. **Fix identifiers and constraints.** Every variant has a stable ID; SKU uniqueness is scoped to the tenant or channel; one option-value combination per product is unique. Back these with database constraints, not only form validation.
5. **Model price as data, not a column on the product.** Use a price record keyed by variant, currency and price list or market, with effective dates. Store money in integer minor units with an explicit currency; never a float.
6. **Model categories and merchandising separately.** A taxonomy category describes what the product is; a collection or tag describes how it is merchandised. Keep both, and avoid a category cycle.
7. **Attach media with accessible metadata.** Store a stable asset reference, a sort position, a media type and alt text. Generate derivatives asynchronously; do not block product save on image processing.
8. **Define search attributes explicitly.** Choose indexed fields (title, description, tags, category, vendor, attributes), facet fields and a rank signal. Treat the search index as derived and rebuildable, never as the source of truth.
9. **Define lifecycle and publication.** Draft is editable and invisible; active is purchasable on named channels; archived is retained for history and not purchasable. Publication is per channel and can be scheduled.
10. **Plan import, reindex and rollout.** Backfill in bounded batches with a checkpoint, dual-read where the old and new model coexist, and a reindex that can run without blocking writes.
11. **Verify with the real surface.** Query the storefront or admin, inspect one product end to end, confirm historical orders still resolve, and record what was not checked.

### Modeling decisions

| Decision | Safe default | Alternative and cost |
|---|---|---|
| Product versus variant | Product holds shared content; variant is the only purchasable unit | Product-level price only when exactly one variant can ever exist |
| Option model | Shared option definitions plus per-variant values | Inline per-variant option strings are simpler but make filtering and dedupe harder |
| SKU scope | Unique per tenant, reused never | Global uniqueness constrains marketplaces and imports |
| Price storage | Price rows by variant, currency and price list | A single price column blocks multi-market and scheduled pricing |
| Category source | External taxonomy plus local overrides | Free-text categories drift and break reporting |
| Media storage | Object storage plus CDN URL and metadata row | Storing blobs in the primary database couples storage to catalog writes |
| Search index | Derived, versioned and rebuildable | Index as source of truth makes recovery and schema change unsafe |
| Delete | Archive, then purge by retention policy | Hard delete breaks order history and inbound links |

Financial invariant: a displayed price must equal the price record selected by variant, currency, market and effective time; no request-supplied price is trusted. This skill owns price **presentation and storage**; cart totals and tax are owned by `ecommerce-cart`.

## Correctness, security, performance and operations

### Correctness

- Variant identity is stable across edits. Renaming a title or reordering options must not change the variant ID that carts and orders reference.
- One option-value combination per product is unique, and every variant maps to exactly one published option combination.
- Money uses integer minor units and an explicit ISO currency; rounding rules are documented once.
- Price changes are effective-dated or versioned; an order created before a change must not reprice from the new catalog.
- Category and collection membership are validated; no cycles, no orphan parents, no duplicate slugs.
- Media references resolve; a missing asset renders a placeholder rather than a broken storefront.
- Archived products remain readable for order history and support, but cannot enter a new cart.

### Security

- Catalog writes require an explicit role; storefront read access is not write access. Authorize on the server, not in the admin UI.
- Treat product descriptions and rich text as untrusted HTML. Sanitize on write and on render; never inject raw merchant HTML into an admin or storefront template.
- Media ingestion validates content type, size and decode safety; remote URL fetches are an SSRF risk and need an allowlist and timeouts.
- Do not expose internal cost, supplier or margin fields through public catalog queries. Serialize a public projection.
- Category, tag and search inputs are parameterized; do not concatenate them into index queries.
- Bulk import files can contain formulae and scripts; treat them as data, not executable content.

### Performance and operations

- Avoid N+1 variant and media reads; fetch variants and media in bounded batches or one query.
- Index the foreign keys and filters used by storefront listing: product status, channel, category, updated time and variant SKU.
- Reindex in the background with a versioned alias; never drop the live index first.
- Cache public catalog reads with explicit invalidation on publish, archive and price change. Do not cache per-customer price without a key.
- Media derivatives are generated once and stored; regenerating on every request is a latency and cost defect.
- Version-dependent advice: variant limits, option limits, publication models, media types and search syntax differ by platform and API version. Verify them.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Product and variant conflated | Two sizes share one SKU and one stock count | Split the purchasable unit into variants; migrate carts and orders by explicit mapping |
| Option explosion | Thousands of variants, slow admin, unusable picker | Cap axes, remove unsellable combinations, move free-form attributes out of options |
| Price drift | Storefront and checkout disagree | Read one price source at one effective time; add a consistency check |
| Float money | One-cent rounding differences | Store minor units; define rounding and allocate remainders explicitly |
| Duplicate SKU | Two variants fulfil the same physical item | Add a scoped unique constraint; reconcile inventory before merging |
| Category cycle | Navigation recursion or missing products | Validate parent chain on write; repair with a reviewed script |
| Broken media | 404 images, missing alt text | Verify asset existence; require alt text; backfill derivatives |
| Stale search | New product absent or archived product visible | Rebuild the index from the source of truth; add freshness monitoring |
| Unsafe HTML | Stored XSS in description | Sanitize, re-scan stored content, invalidate caches |
| Destructive delete | Order history loses product context | Archive instead; orders keep immutable snapshots |

Recovery: stop the write path, preserve the affected rows, determine whether the defect is data or rendering, repair with a bounded and reviewed script, then re-run the storefront and order-history checks. Report `blocked` when the platform version, admin access or source data is unavailable.

## Verification and completion criteria

- **Model check:** for a representative product, every variant has a unique ID, SKU, option combination, currency and price; no unsellable combination exists.
- **Constraint check:** attempt a duplicate SKU and a duplicate option combination; both are rejected by the database or platform, not only by the form.
- **Price check:** select a product in two markets or currencies and confirm the storefront price matches the intended price record at a fixed time.
- **Lifecycle check:** draft is not publicly queryable; active is; archived is absent from listing. Support/admin may still resolve an archived product, but historical order rendering uses the immutable order-line snapshot and must not depend on live catalog rows.
- **Media check:** every referenced asset resolves, has alt text and a stable derivative URL.
- **Search check:** create, update and archive a product; confirm the index reflects each state within the documented freshness target.
- **Import check:** run a bounded batch on a copy, verify counts, rejected rows and idempotent re-run.
- **Evidence:** record platform and API version, commands or queries, observed output and anything not run. Never claim a migration, reindex or storefront test passed unless it ran.

Complete when the product/variant model, constraints, price source, taxonomy, media, search projection and lifecycle are defined and exercised on the detected platform, and historical orders still resolve.

## Related first-party skills

Load only what the task needs. `payments`, `search` and `notifications` are planned; `email` is ready. Use the first-party fallback for planned skills and record the gap.

| Skill | Load when | Boundary |
|---|---|---|
| `ecommerce` | The request spans catalog, cart, orders and fulfillment | Family entry point and selection |
| `ecommerce-cart` | Prices, options or availability feed a cart total | Cart pricing and discounts |
| `ecommerce-orders` | Historical order lines must keep catalog context | Immutable order snapshots |
| `ecommerce-admin` | Catalog edits need roles, approvals and audit | Back-office workflow |
| `database`, `database-migrations` | Schema, constraints, import or backfill | Persistence and change sequencing |
| `backend-validation` | Import or admin input needs strict parsing | Boundary validation |
| `backend-data-access` | Variant/media reads cause N+1 or projection issues | Query and repository shape |
| `api-design-rest` | A catalog API is exposed to partners or storefront | Contract design |
| `security` | Rich text, media upload or public projection risk | Security review |
| `search` (planned) | Index engine, relevance or facets dominate | Index implementation |
| `frontend-*` | Product listing, detail or media rendering | Presentation |

## External recommendations

None. The catalog model is first-party and platform-neutral; official platform documentation is the source for API mechanics. No external skill is bundled, installed or implied.

## Sources

- Shopify, *Product* object, GraphQL Admin API 2026-10, accessed 2026-12-08: https://shopify.dev/docs/api/admin-graphql/latest/objects/Product
- Shopify, *Product model components* and standard product taxonomy, accessed 2026-12-08: https://shopify.dev/docs/apps/build/graphql/migrate/new-product-model/product-model-components
- Shopify, *Product media*, accessed 2026-12-08: https://shopify.dev/docs/apps/build/online-store/product-media
- Shopify, *Idempotent requests*, accessed 2026-12-08: https://shopify.dev/docs/api/usage/idempotent-requests
- Medusa, *Commerce modules* documentation, accessed 2026-12-08: https://docs.medusajs.com/
- Schema.org, *Product* vocabulary, accessed 2026-12-08: https://schema.org/Product
- W3C, *HTML Media* and image `alt` guidance, accessed 2026-12-08: https://www.w3.org/WAI/tutorials/images/
- OWASP, *Cross Site Scripting Prevention Cheat Sheet*, accessed 2026-12-08: https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html

Exact platform versions, endpoint names and limits are in [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Catalog model](references/catalog-model.md) | Designing products, variants, options, identifiers and constraints |
| [Search and publication](references/search-and-publication.md) | Defining indexed attributes, facets, channels, lifecycle and reindexing |
| [Pricing and tax boundaries](references/pricing-and-tax.md) | Storing prices by market or currency and handing tax to the cart or tax service |
| [Failure modes](references/failure-modes.md) | A catalog defect needs a cause, evidence and a recovery path |
| [Sources](references/sources.md) | Confirming a platform version, field name or limit before citing it |
