# Shopify Admin API sources

## When to load this reference

Load when a claim depends on a Shopify API version, endpoint, header, limit or date, or when recording what was reviewed for an integration decision.

## Review register

Check date: 2026-12-09. API version reviewed: `2026-10` (latest stable at that date).

| Source | Version / date | Used for | Status |
|---|---|---|---|
| GraphQL Admin API reference | 2026-10 | Endpoint, auth header, error codes, cost metadata | Opened 2026-12-09 |
| REST Admin API reference | 2026-10; legacy since 2024-10-01 | REST status, limits, migration boundary | Opened 2026-12-09 |
| About Shopify API versioning | Living document; release table at check date | Quarterly schedule, support window, fall-forward | Opened 2026-12-09 |
| GraphQL Admin API rate limits | Living document | Cost model, plan-based restore rates | Opened 2026-12-09 |
| Bulk operations guide (queries and imports) | Living document | JSONL, limits, concurrency | Opened 2026-12-09 |
| Paginating results with GraphQL | Living document | Cursor pagination, 25,000-object cap | Opened 2026-12-09 |
| About webhooks | Living document | Topics, subscriptions, ordering | Opened 2026-12-09 |
| Verify webhook deliveries | Living document | HMAC procedure, dedupe headers, retries | Opened 2026-12-09 |
| Access tokens | Living document | Token types, lifetimes, grants, migration dates | Opened 2026-12-09 |
| About app authentication | Living document | Grants, ID token, managed installation | Opened 2026-12-09 |
| Shopify API access scopes | Living document | Scope semantics, approval classes | Opened 2026-12-09 |
| About metafields | Living document | Ownership, definitions, access settings | Opened 2026-12-09 |

## Version-dependent facts

- The latest stable API version and its retirement date change every quarter.
- Token lifetimes and the expiring-offline-token mandate have dated rollout milestones.
- Bulk concurrency changed at API version 2026-01.
- Rate-limit restore rates and bucket values depend on the store plan and are exposed per response.
- Scope names, approval requirements and resource coverage change between versions.
- REST has been legacy since 2024-10-01 and is closed to new public apps from 2025-04-01.

## Claim-to-source map

| Claim | Source |
|---|---|
| Admin GraphQL endpoint and `X-Shopify-Access-Token` header | GraphQL Admin API reference |
| GraphQL errors can arrive with HTTP 200 | GraphQL Admin API reference, "Status and error codes" |
| Cost is per field and bucket is per app+store | GraphQL Admin API reference; rate-limits guide |
| REST limit is 40 requests/app/store/minute | REST Admin API reference, "Rate limits" |
| Versions release quarterly and overlap at least nine months | About Shopify API versioning |
| Pagination caps at 25,000 objects | Paginating results with GraphQL |
| HMAC is base64 SHA-256 of the raw body with the client secret | Verify webhook deliveries |
| Bulk mutation JSONL is capped at 100 MB and 24 hours | Bulk import guide |

## Recording new evidence

Record the page title, the API version shown, the section, the URL and the access date. Prefer `shopify.dev` primary pages over search snippets or community posts. Do not cite a version or limit you did not see on the page. Shopify documentation is proprietary but public; never imply access to Shopify source code.
