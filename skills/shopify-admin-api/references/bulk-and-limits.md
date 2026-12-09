# Bulk operations and limits

## When to load this reference

Load when a job must move more data than interactive pagination allows, when requests are being throttled, or when deciding whether an existing REST call should migrate.

## Rate limits

### GraphQL Admin API

Cost-based, per app and per store, enforced with a leaky bucket:

| Store plan | Restore rate |
|---|---|
| Standard | 100 points/second |
| Advanced Shopify | 200 points/second |
| Shopify Plus | 1000 points/second |
| Shopify for enterprise | 2000 points/second |

A query has a maximum cost; exceeding it returns `MAX_COST_EXCEEDED`. Exceeding available points returns `THROTTLED`. The bucket size and current balance are in `extensions.cost.throttleStatus`; do not hard-code them.

Backoff: stop issuing requests, wait about a second (the documentation's recommended backoff), add jitter, and retry. Persist the cursor so a retry resumes rather than restarts.

### REST Admin API (legacy)

- 40 requests per app per store per minute, replenishing at 2 per second.
- 10x the limit on Shopify Plus.
- `429 Too Many Requests` with `Retry-After`.
- `X-Shopify-Shop-Api-Call-Limit` shows usage.

REST is legacy since 2024-10-01. New public apps must be GraphQL-only from 2025-04-01.

## Bulk operations

Bulk operations run a query or mutation asynchronously and write JSONL to a file you download.

### Bulk query

1. Enable bulk operation access for the app in the Dev Dashboard. Without it the request is denied.
2. Submit:

```graphql
mutation {
  bulkOperationRunQuery(
    query: """
    {
      products {
        edges {
          node { id title }
        }
      }
    }
    """
  ) {
    bulkOperation { id status }
    userErrors { field message }
  }
}
```

3. Poll the returned bulk operation for `status`, `objectCount`, `rootObjectCount`, `url` and `partialDataUrl`.
4. Download `url` and process the JSONL line by line. Each line is a JSON object; nested connections appear as separate lines rather than nested JSON, so follow the guide's structure for parent-child linkage.

Limits: the query must include at least one connection field, supports up to five connections, and nesting depth is two levels.

### Bulk mutation

1. Upload the JSONL variables file with a staged upload.
2. Run `bulkOperationRunMutation` with the mutation string, the staged upload path and an optional `clientIdentifier` (10–255 characters).
3. Poll, then inspect the result JSONL for per-line errors.

Limits at the check date:

- JSONL input at most 100 MB.
- The operation must complete within 24 hours or it is stopped and marked failed.
- Any Admin API mutation is allowed except the bulk mutations themselves.
- The mutation is limited to one connection field.
- From API version 2026-01, up to five bulk mutation operations per shop can run at once; earlier versions allowed one of each type. Query and mutation operations can run at the same time.

Bulk operations are subject to the same app-level access and scopes as synchronous calls.

## Choosing a method

| Need | Method |
|---|---|
| Small interactive page | GraphQL connection, `first` <= 250 |
| Full catalog scan | GraphQL pagination with stable sort, up to 25,000 objects |
| Larger export | Bulk query |
| Large import or update | Bulk mutation from staged JSONL |
| Existing legacy integration | REST until migrated; do not add new REST |

## Memory and reliability

- Stream the JSONL download; do not buffer a multi-hundred-megabyte file.
- Validate every line and count processed versus failed objects.
- Store the bulk operation ID and the local checkpoint so an interrupted job can reconcile.
- A completed bulk job is a point-in-time export of a query, not a transaction snapshot; expect later changes and reconcile by ID.
- Cap concurrency per shop and per app so interactive requests still have budget.
