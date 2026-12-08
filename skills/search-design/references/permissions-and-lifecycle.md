# Permissions and index lifecycle

Load when search results must respect tenancy or document-level access, or when an index must change without downtime.

## Permission-aware filtering

### Where the filter belongs

The permission filter must be part of the query, applied before ranking, pagination and facet computation. Filtering a page after retrieval is wrong even when the UI hides the result:

- pages become short or empty;
- total counts and facet values reveal documents the user cannot see;
- caches keyed without the user/tenant can serve another user's results;
- highlights or snippets can leak text.

### Enforcement options

| Approach | How it works | Tradeoff |
|---|---|---|
| Application-built filter clause | The service adds `tenant_id: X` and/or ACL terms to every query | Simple and portable; one missed code path is a leak. Centralize it. |
| Scoped API keys / search-only keys | The key embeds a filter or allowed index; the client cannot widen it | Stronger separation; key lifecycle and rotation must be managed |
| Document-level security | The engine evaluates a role/query per user at query time | Centralized; performance and feature support vary by engine/version |
| Row-level security in the source DB | For database full-text search, the policy applies to the search SQL too | Native if all reads go through the DB; not applicable to an external index |

Whichever is used, the index must contain the fields the filter needs, and those fields must be filterable (`keyword` in Elasticsearch/OpenSearch, listed in `filterableAttributes` in Meilisearch, marked `facet` in Typesense, ordinary columns in PostgreSQL).

### ACL modeling

- **Tenant**: a single `tenant_id` is the common case. Include it in every document and in every cache key.
- **Role/group**: store a terms array (`visible_to: ["role:admin", "group:42"]`) and filter with a terms query of the user's principals.
- **Per-document share**: a list of user/group ids. Watch for high-cardinality arrays and filter cost.
- **Public/private**: a visibility enum, combined with the above.
- **Changing permissions**: an ACL change is a document update and must go through the same synchronization path as content. A stale ACL is a security bug.

### Verification

Always run a negative test: authenticate as a user with no access and assert zero hits and zero facet counts. Then test a partial-access user: the counts must equal the visible subset, not the whole corpus. Test cached and paginated responses, not only page one.

## Index lifecycle

### Templates and aliases

- Define an index template (component templates in Elasticsearch/OpenSearch; collection schema in Typesense; settings in Meilisearch) so every new index has the same mapping and settings.
- Applications read and write through an **alias**, never a physical index name. A reindex becomes an alias swap, and a rollback is swapping back.
- Keep a naming convention: `products-v17` (physical), `products` (write alias), `products-search` (read alias) if reads and writes need different targets during a swap.

### Rollover and retention

- Roll over by size, age or document count when indices grow unbounded or time-based retention matters.
- Apply a retention/delete policy to old indices; search copies otherwise outlive the source data.
- Snapshot before destructive actions. An alias swap is reversible; a deleted index is not.

### Mapping changes

- Adding a new field is usually safe and can be done on a live index.
- Changing a field's type, analyzer, or `index`/`doc_values` settings generally requires a new index and a reindex.
- Use a new index, not an in-place mutation: reindex into `products-v18`, verify counts and a query set, then swap. Keep `v17` until the rollback window expires.
- Incompatible changes include text→keyword, keyword→numeric, changing an analyzer, and enabling fielddata on text.

### Reindex sequence

1. Create the target index from the template.
2. Backfill from the source of truth (not from a stale replica).
3. Catch up changes that occurred during the backfill from the outbox/CDC stream.
4. Verify counts, checksums or sampled documents, and replay the labeled query set.
5. Swap the alias atomically.
6. Keep the old index for the rollback window, then delete it.

Steps 2–3 are the hard part: a backfill that ignores concurrent writes silently loses updates. See `search-synchronization` for the catch-up mechanics.

### Rehearsal

Rehearse on a copy with production-like volume. Record: reindex duration, index size, disk needed for two indices, query latency during the reindex, and the rollback time. A reindex plan without a measured duration is a guess.
