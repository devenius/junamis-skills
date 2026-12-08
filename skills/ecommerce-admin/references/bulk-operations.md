# Bulk operations

## When to load this reference

Load when building or running a CSV import, mass price or stock update, catalog export, order export or any job that touches many live commerce rows. Load it before executing against shared data.

## Job shape

| Stage | Output | Safeguard |
|---|---|---|
| Upload | Stored file with checksum | Size and type limits; malware scan |
| Parse | Validated rows plus errors | Strict schema; reject unknown columns |
| Preview | Affected count and sample diff | Human review for high impact |
| Approve | Approval record | Separation of duties |
| Execute | Batched changes with checkpoint | Bounded concurrency; resumable |
| Report | Per-row success, skip or error | Downloadable and retained |
| Rollback | Compensating job or before-values | Not a database transaction promise |

## Rules

- Bound the row count and the batch size. A single transaction over a large file locks tables and cannot be retried cheaply.
- Make each row idempotent by a natural key (SKU, order number, variant ID). Re-running must not duplicate.
- Checkpoint after each batch so a failure resumes instead of restarting.
- Continue past row-level validation errors and report them; stop on systemic errors such as auth failure or schema mismatch.
- Revalidate domain rules at apply time. A price or stock value valid at preview may be invalid at execution.
- Do not let a bulk import bypass the same use cases the UI uses.

## Import validation

- Required columns and types; reject unknown headers.
- Duplicate keys within the file.
- Referenced variants, locations or orders exist and are in scope.
- Money in minor units and one currency per column set.
- No formula injection in spreadsheet cells; escape leading `=`, `+`, `-`, `@`.
- No HTML or script in text fields unless sanitized.

## Export safety

- Cap rows and require a stated purpose.
- Redact payment data and unnecessary PII.
- Encrypt at rest and use expiring signed links.
- Log who exported what and when.
- Delete the file after the retention window.
- Never export secrets, full card data or provider credentials.

## Rehearsal

1. Run on a copy with production-like volume.
2. Compare preview count to applied count.
3. Force a mid-batch failure and confirm resume without duplicates.
4. Run the same file twice and confirm idempotency.
5. Verify audit rows and per-row report.
6. Measure lock time and replication lag.

## Rollback

There is no universal rollback for a bulk change. Keep before-values for every changed row, or design a compensating job from the per-row report. State clearly what cannot be restored, especially deletes and price history overwritten in place. Prefer append-only price and movement records over destructive updates.

## Sources

- Shopify, *Bulk operations*, accessed 2026-12-08.
- PostgreSQL 19, *Transaction Isolation* and locking, accessed 2026-12-08.
