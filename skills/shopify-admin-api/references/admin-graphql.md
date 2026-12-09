# Admin GraphQL

## When to load this reference

Load when writing or reviewing Admin API queries and mutations, interpreting GraphQL errors, choosing between `nodes` and `edges`, estimating cost, or paginating a connection.

## Endpoint and versioning

Send `POST` requests to:

```text
https://{store_name}.myshopify.com/admin/api/{api_version}/graphql.json
```

Include `Content-Type: application/json` and `X-Shopify-Access-Token: {access_token}`. Pin `{api_version}` to a supported stable release; at the 2026-12-09 check that was `2026-10`. The response header `X-Shopify-API-Version` reports the version that actually served the request, which differs from the request when Shopify fell forward from an inaccessible version.

REST lives at `https://{store_name}.myshopify.com/admin/api/{api_version}/{resource}.json` and is legacy. Do not introduce it into a new public app.

## Identifiers

Shopify objects use global IDs:

```text
gid://shopify/Product/123456789
```

Most mutations take a `gid` rather than the numeric legacy ID. REST responses expose both a numeric `id` and `admin_graphql_api_id`; convert deliberately and store the global ID as the canonical key.

## Query shape

```graphql
query ProductsPage($first: Int!, $after: String) {
  products(first: $first, after: $after, sortKey: ID) {
    nodes {
      id
      title
      updatedAt
    }
    pageInfo {
      hasNextPage
      endCursor
    }
  }
}
```

- `nodes` is preferred over `edges`; use `edges` only when the per-edge cursor is needed.
- Request only fields you consume. Every selected field contributes to cost.
- Use variables, not string interpolation, so the query can be validated and reused.
- Connection fields accept `first` (and often `query`, `sortKey`, `reverse`); some support `last`/`before`.

## Mutation shape

```graphql
mutation RenameProduct($input: ProductInput!) {
  productUpdate(input: $input) {
    product {
      id
      title
    }
    userErrors {
      field
      message
    }
  }
}
```

A mutation succeeded only when the response has no top-level `errors` and `userErrors` is empty. The error field's name varies by mutation (`userErrors` is common but not universal), so request the field the payload defines. If a top-level error occurs after the server saved the change, check the object before retrying.

## Error handling

GraphQL can return HTTP `200` with an `errors` array:

```json
{
  "errors": [
    {
      "message": "Query cost is 2003, which exceeds the single query max cost limit (1000).",
      "extensions": { "code": "MAX_COST_EXCEEDED", "cost": 2003, "maxCost": 1000 }
    }
  ]
}
```

Structured codes include `THROTTLED`, `ACCESS_DENIED`, `SHOP_INACTIVE` and `INTERNAL_SERVER_ERROR`. `MAX_COST_EXCEEDED` appears for a query above the per-query cost limit.

HTTP-level errors that do occur: `400 Bad Request`, `402 Payment Required` (frozen shop), `403 Forbidden` (e.g. fraudulent shop), `404 Not Found`, `423 Locked` (unavailable shop), and `5xx`. Include the request ID from an internal error when escalating.

## Cost and throttling

The response includes cost metadata:

```json
"extensions": {
  "cost": {
    "requestedQueryCost": 3,
    "actualQueryCost": 3,
    "throttleStatus": {
      "maximumAvailable": 2000.0,
      "currentlyAvailable": 1997,
      "restoreRate": 100.0
    }
  }
}
```

Treat `maximumAvailable` and `restoreRate` as observed values for the current app and store plan, not constants. On `THROTTLED`, stop sending requests, wait roughly a second or until the bucket has refilled, and retry with jitter. Reduce cost before adding retries: fewer fields, smaller pages, narrower filters, or a bulk query.

## Pagination

```text
first page  -> pageInfo.endCursor
next page   -> products(first: 250, after: endCursor)
stop        -> pageInfo.hasNextPage == false
```

- Maximum page size: 250 resources.
- Storefront/Liquid GraphQL pagination is capped at 25,000 objects (counts saturate at 25,001); the Admin GraphQL API supports higher limits, so use bulk operations for large exports.
- For a complete scan, sort by a stable key (`sortKey: ID`). With `TITLE` or `UPDATED_AT`, a concurrent update can move a node before the cursor (missed) or after it (duplicated).
- The list is not a snapshot: nodes created or changed during the scan may be missed or repeated. Reconcile by ID afterward.
- Prefer bulk queries for volumes beyond the pagination limits.

## Metafields

```graphql
mutation SetMetafields($metafields: [MetafieldsSetInput!]!) {
  metafieldsSet(metafields: $metafields) {
    metafields { id namespace key value }
    userErrors { field message }
  }
}
```

- A metafield is namespace + key + type + value, optionally governed by a definition.
- `$app` (GraphQL) or `app` (TOML) is the reserved namespace for app-owned data.
- Merchant-owned data uses a non-reserved namespace such as `custom`.
- App-data metafields are owned by `AppInstallation` and hidden from the admin.
- Access is configured per surface: `admin`, `storefront`, `customerAccount`.
- Do not store secrets or credentials in metafields; use a secret manager.

## Review checklist

- Version pinned and recorded.
- Every mutation selects its error field.
- No unbounded selection or unbounded page loop.
- Stable sort for full scans; cursor persisted across retries.
- `throttleStatus` logged and backoff implemented.
- Global IDs stored, not numeric IDs.
- Metafield namespace, definition and access intentionally chosen.
