# Failure modes

Load this when a content model change or a relation is producing wrong, missing or duplicated output.

## Symptom to cause

| Symptom | Likely cause | First check |
|---|---|---|
| Shared content edited in one place changed everywhere unexpectedly | Embedded copy that was assumed to be a reference, or a reference that was assumed to be a copy | Inspect whether the field stores an ID or a value |
| Empty slot or crash on a detail page | Dangling reference after a delete | Resolve every reference; inspect the delete policy |
| Duplicate entries | Identity derived from title, slug or path | Compare IDs across source and target |
| Same entry at two URLs | Slug changed without a canonical or redirect | Inspect slug history |
| Old entries fail validation | New required field or removed enum | Count invalid entries; plan a backfill |
| New code misreads old entries | Field reused with a new meaning | Check field history and stored values |
| API returns nothing for a new field | Delivery schema not updated or cached | Compare stored entry, API schema and cache |
| Editor sees a field the API ignores | Admin-only or unexposed field | Check the API projection |
| Block renders wrong component | Discriminator missing or unknown | Log unknown variants; validate the block schema |
| Reordering blocks loses content | Order stored outside the block or not persisted | Verify list order round-trips |
| Merged term still appears | Documents still point at the old term | Re-point and redirect; rebuild caches |
| Localized field shows the wrong language | Fallback applied per field inconsistently | Print the resolved locale for each field |
| Import created new IDs | Target generated IDs instead of preserving the crosswalk | Re-run with an explicit ID map and rollback |
| Migration "done" but fields empty | Counts matched at the record level only | Reconcile per field and per asset |

## Triage

1. Stop writes to the affected type or field if data is being corrupted.
2. Snapshot the current entries, schema and rendered output.
3. Identify whether the fault is the content, the schema, the query or the renderer.
4. Repair the source of truth, then rebuild every derived consumer.
5. Reconcile and record what changed and what remains uncertain.

## Model smells

- One type with many mutually exclusive optional fields.
- A reference field that is actually used as a copy.
- A taxonomy stored as comma-separated text.
- A "body" rich-text field that the template parses.
- IDs that look like dates, titles or paths.
- The same fact stored in two places with no owner.
- Required fields that are empty in most existing entries.
- Deprecated fields still populated and still read.

## Reporting blocked work

When the platform, export or consumer is unavailable, report `blocked`, name the missing evidence, and propose the smallest safe next step. Never claim that a schema change, backfill or import succeeded without observed output.
