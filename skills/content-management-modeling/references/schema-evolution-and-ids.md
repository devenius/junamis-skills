# Schema evolution and stable identifiers

Load this when changing a live content model or choosing how entries are identified.

## Compatible change patterns

| Change | Safe approach | Risk |
|---|---|---|
| Add optional field | Add, backfill if needed, document | Low |
| Add required field | Add optional with a default, backfill, then require | Publish/build failures for old entries |
| Rename field | Add new, dual-read/write, backfill, remove old | Consumers reading the old name |
| Change type | Add the new field, migrate values, keep the old readable | Coercion that silently changes meaning |
| Split field | New fields, migration mapping, deprecate the original | Losing combined values |
| Merge fields | Precedence rule, conflict report, then one field | Silent overwrite |
| Remove enum value | Mark deprecated, migrate content, then remove | Existing entries become invalid |
| Remove field | Confirm no consumer reads it and no content depends on it | Data loss |
| Remove type | Export, reassign or archive entries first | Orphaned references |

Keep old and new shapes readable for at least one deploy window, because application versions overlap during a rolling deploy.

## Versioning the schema

- Store the schema in version control if the platform allows it; treat it like code.
- Record a schema version with each entry when read-time compatibility depends on it.
- Keep a migration log: date, author, intent, script, counts before and after, rollback.
- Prefer forward-only, idempotent migrations that can be re-run safely.
- Back up content and media before a destructive change, and prove the restore.

## Backfill

1. Export or query the affected entries and count them.
2. Classify: values that map cleanly, values that need judgement, entries that are empty or broken.
3. Write a dry run that reports counts and a sample diff without writing.
4. Review the diff with an editor for semantic changes.
5. Write in batches, idempotently, with a checkpoint.
6. Reconcile per field: populated, empty, changed, failed.
7. Keep old values until the new field is verified.
8. Roll back by restoring the field or the snapshot, not by guessing inverse edits.

JSON Patch (RFC 6902) and JSON Merge Patch (RFC 7396) are useful for expressing and reviewing document-level changes, but they are not a migration strategy by themselves: they do not know which entries to touch, how to map values or how to reconcile.

## Identifiers

Separate the concerns:

| Concern | Use | Notes |
|---|---|---|
| Entry identity | Opaque, immutable ID | Never derived from title, slug, path or position |
| Public URL | Slug or path | Human-readable, may change, needs history |
| Asset identity | Content hash or opaque ID | Deduplicate by checksum; keep original filename as metadata |
| Term identity | Stable ID per concept | Label and slug may change or localize |
| External identity | Namespaced key from the source system | Needed for imports and crosswalks |
| Version identity | Monotonic version or snapshot ID | Enables reproducible publish and rollback |

ID options include UUIDs (RFC 9562, with time-ordered UUIDv7 for index locality), ULIDs, cuid2, or database-native IDs. The algorithm matters less than the properties:

- **Unique** across the environments and systems that will merge.
- **Opaque**: consumers do not parse meaning out of it.
- **Stable**: it survives renames, re-imports, localization and deployment.
- **Non-reused**: a deleted ID is retired, not reassigned.
- **Unguessable** where content is private.
- **Sortable** where ordered inserts and pagination matter.

## URLs and slugs

Identity is not the URL, and the URL is not the identity. Keep a slug history table or redirect map:

```text
entry_id -> [ {slug, locale, valid_from, valid_to, redirect_to} ]
```

When a slug changes, keep the old one redirecting for as long as links may exist. Decide one canonical URL per entry per locale and make everything else redirect to it.

## Review checklist

- A rename demonstrates ID preservation and a working redirect.
- An import demonstrates an ID crosswalk, not name matching.
- A required-field change has a backfill and a rollback.
- A removed field has no remaining consumers and its content is archived.
- Every external system that stores IDs agrees with the content store.
