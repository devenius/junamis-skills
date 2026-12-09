# Migration playbook

Use this reference when scoping a migration or building the pipeline. It assumes a target model already exists or is being fixed in parallel.

## 1. Scope and inventory

Write a one-page scope statement before touching data:

- **Move:** object types and states that must exist in the target.
- **Archive:** content kept read-only in the source or an archive store.
- **Drop:** content deliberately discarded, with a reason and an owner.
- **Defer:** content moved later, and the redirect or placeholder that covers it meanwhile.

Then inventory the source with reproducible queries. Store each query and its result, not just the number.

| Object | Count fields worth recording |
|---|---|
| Entries | Per type, per status (draft, published, archived), per locale |
| Assets | Count, total bytes, MIME type, duplicates by checksum, missing files |
| Relations | Reference edges per type; orphans and self-references |
| Taxonomy | Tags, categories, hierarchy depth, unused terms |
| URLs | Route count, canonical count, sitemap count, known inbound links |
| Users | Authors and roles, and whether identity should move at all |
| Redirects | Existing redirects that must be preserved, flattened or retired |

Reconcile the inventory against the platform's own dashboard or API total. A difference is a finding: hidden drafts, deleted-but-referenced records, or a filter you forgot.

## 2. Schema mapping

Build a mapping table with one row per source field. Do not summarize at the content-type level; the losses hide in fields.

| Column | Meaning |
|---|---|
| Source path | Exact field, including component or block nesting |
| Target path | Exact field, or `quarantine.<name>` when unmapped |
| Type | Scalar, array, reference, asset, rich text, JSON |
| Transform | Identity, rename, join, split, slugify, date normalize, HTML to portable text |
| Cardinality | One-to-one, one-to-many, many-to-one |
| Required | Whether the target rejects the entry without it |
| Loss | What is lost and why it is acceptable |

Rules that prevent most rework:

- **Map references before copies.** If the source embeds a copy of an author or product, decide whether the target wants a reference; if so, deduplicate the copies into one target entity first.
- **Keep unknown rich-text nodes.** Put unrecognized marks, embeds and inline objects into a quarantine field rather than dropping them. A later pass can map them.
- **Normalize once.** Dates to one timezone and format, whitespace, HTML entities, and slug rules belong in one transform function used everywhere.
- **Preserve stable identity.** Store `source_system`, `source_id`, `source_updated_at` and `target_id` on or beside every migrated item. This is the join key for validation, delta sync and rollback.
- **Do not "fix" content during migration.** Cleanup changes should be separate, reviewable steps; mixing them makes a mismatch impossible to attribute.

## 3. Pipeline shape

Use three stages with durable boundaries:

1. **Extract** the raw source to an immutable snapshot (JSON/NDJSON plus downloaded media). Record the snapshot time, token scope and query. Never re-query during transform.
2. **Transform** the snapshot into target-shaped documents with a pure function. Validate against the target schema. Emit a reject file with the source ID and the reason instead of dropping bad records.
3. **Load** the transformed documents through the target's supported API or import path, in dependency order (assets and taxonomies, then leaf entries, then entries that reference them, then navigation and settings).

Operational properties:

- **Idempotent:** upsert by natural key or a migration ID; keep a processed ledger.
- **Resumable:** checkpoint after each page or batch; a failure resumes without replaying successful writes.
- **Bounded:** rate-limit to the target's published limits, retry only transient errors, and stop on validation errors.
- **Observable:** log counts per stage, rejects, retries and duration; never log tokens or full personal records.
- **Reversible:** keep the raw extract and the ID map until the source is retired and the soak period ends.

## 4. Validation queries

Run these after each full load, and again after any delta:

1. **Count by type and status:** source snapshot = migrated + dropped + quarantined + rejected, with each remainder explained.
2. **Referential integrity:** every reference target exists; every asset reference has an uploaded asset; no self or cyclic relation the target cannot render.
3. **Field fidelity:** hash normalized field values and compare a stratified sample (short, long, embedded, localized, empty).
4. **Rich text:** compare node-type counts between source and target for a sample; list quarantined node types.
5. **Media:** checksum set difference is empty; duplicate groups are reviewed; alt-text coverage is reported.
6. **Idempotency:** run the load twice and assert no new records and no checksum changes.
7. **URL map:** every old URL has exactly one mapping; targets exist; no chains or loops.

## 5. Deliverables

- Scope statement and inventory snapshot.
- Field mapping table and loss log.
- Pipeline code with a dry-run mode and fixtures for the transform.
- Reject and quarantine reports.
- ID map and raw extract archive.
- Reconciliation report with the queries used.
- Cutover and rollback plan (see [cutover](cutover-and-rollback.md)).
