# Admin API failure modes

## When to load this reference

Load when a call misbehaves and you need a cause, the evidence that confirms it, and a safe recovery.

## Authentication and authorization

| Symptom | Likely cause | Evidence | Recovery |
|---|---|---|---|
| `401 Unauthorized` | Missing, expired or revoked token | Token type, `expires_in`, install state | Refresh or reinstall; do not retry in a loop |
| `ACCESS_DENIED` in `extensions.code` | Token lacks the scope, or the online user lacks permission | Compare declared with granted scopes; check token type | Add the minimum scope or use an offline token |
| REST `403` | Incorrect scopes | `X-Shopify-Shop-Api-Call-Limit`, scope list | Same as above |
| Works for one staff member, not another | Online token is user-scoped | `associated_user` and per-user permissions | Cache per user; use offline for background work |
| `402 Payment Required` | Shop frozen | Response body | Merchant must resolve billing; do not retry |
| `423 Locked` | Shop unavailable or rate-limit abuse | Response body | Stop; investigate |

## Versioning

| Symptom | Likely cause | Evidence | Recovery |
|---|---|---|---|
| Field suddenly missing or behavior changed | Version fell forward after retirement | Requested vs `X-Shopify-API-Version` | Pin a supported version and update the app |
| Deprecation warnings | Field deprecated in a supported version | Dev Dashboard alerts, changelog | Migrate before removal |
| App delisted | Unsupported resource used past the deadline | Dev Dashboard alert | Upgrade immediately |

## Throttling and cost

| Symptom | Likely cause | Evidence | Recovery |
|---|---|---|---|
| `THROTTLED` | Bucket exhausted | `throttleStatus.currentlyAvailable` near zero | Back off with jitter, then reduce cost |
| `MAX_COST_EXCEEDED` | One query too expensive | `extensions.maxCost` and `cost` | Split the query or move to bulk |
| Requests succeed alone but fail in a loop | No shared limiter across workers | Aggregate logs | Centralize the limiter; reserve interactive budget |
| Slow pages late in a scan | Deep pagination on a large, filtered set | Query cost and timing | Stable sort, narrower filter, or bulk export |

## Webhooks

| Symptom | Likely cause | Evidence | Recovery |
|---|---|---|---|
| HMAC always fails | Body was parsed before verification, or wrong secret | Middleware order, raw body | Verify on the raw bytes; confirm the client secret |
| Signature valid but wrong data | Old secret during rotation | Rotation time | Accept overlap up to an hour; finish rotation |
| Same event processed twice | No dedupe | Repeated `X-Shopify-Webhook-Id` | Persist seen IDs and make handlers idempotent |
| Events missing | Delivery failure, downtime, retries exhausted | Delivery logs, subscription state | Reconciliation job by `updated_at` |
| Out-of-order updates | No ordering guarantee | Timestamps | Apply last-writer-wins by timestamp or refetch |
| Subscription disappeared | Eight consecutive failures | App logs, warning email | Recreate and fix the endpoint |
| Timeout | Handler did work inline | Response time | Queue and return `200` quickly |

## Data and mutations

| Symptom | Likely cause | Evidence | Recovery |
|---|---|---|---|
| HTTP 200 but no change | `userErrors` ignored | Payload error field | Request and inspect it; fix input |
| Retry duplicated a write | Error occurred after the change was saved | Object state after error | Read before retry; use idempotent inputs |
| Metafield overwritten | Shared namespace or key | Namespace/key owner | Use `$app` for owned data; define access |
| Numeric ID used as global ID | Mixing REST and GraphQL shapes | `admin_graphql_api_id` | Store and pass `gid://` values |
| Partial bulk import | Lines failed | Result JSONL | Parse per-line errors and re-run only failures |

## Reporting a blocked integration

Include: app ID/type, API version, shop plan if relevant, the operation and variables (redacted), HTTP status, `errors[n].extensions.code`, request ID, and what was already tried. Redact access tokens, client secrets, customer data and full payloads. Never claim a live store or deployment was tested when it was not.
