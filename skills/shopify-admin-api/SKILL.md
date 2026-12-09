---
name: shopify-admin-api
description: "Use when building or debugging a Shopify Admin API integration: choosing GraphQL over legacy REST, requesting access scopes and tokens, running bulk export or import operations, verifying webhook HMAC signatures, handling cost-based rate limits, working with metafields, or paginating connections. Covers the Admin API contract for apps and back-office integrations; it does not cover storefront rendering, theme work or app UI packaging."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: shopify
  category: product-integrations
  kind: capability
---

# Shopify Admin API

## Purpose and activation

Build a correct, observable integration against Shopify's Admin API: the GraphQL Admin API for reads and writes, the legacy REST Admin API only where an existing integration still depends on it, and the supporting contracts for tokens, scopes, webhooks, bulk jobs, metafields and pagination.

Activate when:

- an app or back-office integration needs to read or mutate products, orders, customers, inventory, discounts or metafields;
- a sync job must export or import a large catalog and naive pagination is too slow or gets throttled;
- a webhook endpoint must verify that a delivery really came from Shopify before trusting its payload;
- a request fails with `THROTTLED`, `ACCESS_DENIED`, a `userErrors` entry or an unexpected `403`;
- a scope or token model is being designed for a new app;
- metafields or metaobjects need a definition, ownership model and access policy;
- a REST integration must be assessed for migration to GraphQL.

The platform is proprietary hosted SaaS. Work only from published documentation and the API schema; never assume access to Shopify's source, and never imply a self-hosted or locally deployable Shopify.

## When not to use

- **Storefront rendering, themes or Hydrogen.** Use `shopify-hydrogen` or the storefront/theme guidance; this skill stops at the Admin API.
- **Packaging the app, its extensions or its billing.** Use `shopify-apps` for embedded app structure, extensions, Functions, CLI, review and billing.
- **General GraphQL schema design.** Use `api-design-graphql`; this skill covers Shopify's schema conventions and Admin API behavior.
- **General webhook design.** Use `api-design-webhooks` for retry, idempotency and signing patterns; this skill covers Shopify's specific headers and HMAC.
- **Generic commerce modeling.** Use `ecommerce` and its children for carts, orders, fulfillment and catalog invariants that are not Shopify-specific.
- **Authorization policy design inside your own service.** Use `authentication-authorization`; Shopify scopes constrain the app, not your users.
- **Payment provider implementation.** Use `payments` and the Shopify payments extension docs.

## Project discovery

Record the following before changing code or advising:

| Area | Evidence to collect |
|---|---|
| App type | Public, custom or extension-only; whether it has a backend. |
| API version | Version pinned in the URL or client config; whether the response `X-Shopify-API-Version` matches. |
| API surface | GraphQL, REST or both; which resources; whether new public-app rules apply. |
| Auth | Token type (offline, expiring offline, online, delegate), grant, storage, refresh handling. |
| Scopes | Declared scopes versus actually granted scopes from `currentAppInstallation.accessScopes`. |
| Store plan | Standard, Advanced, Plus or enterprise, because GraphQL restore rate depends on it. |
| Workload | Request rate, query cost, object volume, whether a full scan or bulk job is needed. |
| Webhooks | Topics, delivery URL, TLS, raw-body handling, dedupe store, reconciliation job. |
| Data extensions | Metafield namespaces, definitions, ownership, access settings, customer data involved. |
| Acceptance | The query/mutation matrix, failure paths and evidence that prove completion. |

If the app type, API version or granted scopes cannot be established where the advice depends on them, stop and report the gap.

## Workflow

1. **Pin the API version.** Choose a supported stable version and put it in the URL or client. Never rely on `latest`. Record it, because fields and scopes change between quarterly releases.
2. **Choose GraphQL first.** Design against the GraphQL Admin API. Use REST only for an existing integration that has not migrated, and note the migration path.
3. **Model the scopes.** List the reads and writes the feature performs, map them to the smallest scopes, and remember that a write scope also grants read. Request protected or approval-gated scopes only with a stated need.
4. **Design the token lifecycle.** Use expiring offline tokens for background work, online tokens only for per-user interactive work, and delegate tokens for subsystems. Read `expires_in` from the response; never hard-code a lifetime.
5. **Write the query or mutation.** Use global IDs (`gid://shopify/Product/123`), request only needed fields, and read the mutation's `userErrors` field. Verify the payload actually changed.
6. **Budget the cost.** Estimate query cost, read `extensions.cost.throttleStatus` from responses, and back off when throttled. Prefer smaller pages and narrower selections over retries.
7. **Paginate deliberately.** Use `first`/`after` with `pageInfo.hasNextPage` and `endCursor`; sort by a stable key such as `ID` for full scans; cap pages, and handle the Storefront/Liquid 25,000-object pagination limit when that API is involved.
8. **Escalate to bulk operations.** For large exports or imports, run `bulkOperationRunQuery` or `bulkOperationRunMutation`, poll status, then stream the JSONL result instead of holding it in memory.
9. **Subscribe and verify webhooks.** Declare topics in the app configuration or Admin API, verify HMAC over the raw body before parsing, dedupe by webhook ID, respond quickly, and queue processing.
10. **Add reconciliation.** Treat webhooks as hints, not a ledger; schedule an `updated_at`-based fetch for missed events.
11. **Verify and report.** Exercise success, throttled, denied, invalid-input and empty-result paths; state what was run and what remains unverified.

### Versioning facts to re-check

Shopify releases a version each quarter at 5pm UTC on the first day of the quarter. Each stable version is supported for at least 12 months with at least nine months of overlap. At the 2026-12-09 check, `2026-10` was the latest stable, accessible until 2027-10-16 15:00 UTC, and `2027-01` was the release candidate. If an app targets an inaccessible version, Shopify falls forward to the oldest accessible stable version; compare the requested version with the `X-Shopify-API-Version` response header.

## Correctness, security and operations

- **GraphQL errors arrive with HTTP 200.** A request is successful only when there are no top-level `errors` and the mutation's `userErrors` is empty. Check both; a 200 does not mean the write happened.
- **Error codes are structured.** `errors[n].extensions.code` can be `THROTTLED`, `ACCESS_DENIED`, `SHOP_INACTIVE` or `INTERNAL_SERVER_ERROR`. Branch on the code, not on prose. HTTP `400`, `402`, `403`, `404`, `423` and `5xx` have separate meanings, including frozen or locked shops.
- **Throttling is cost-based, not request-based.** The bucket is per app and store. Restore rate depends on the store plan (at the check date: Standard 100, Advanced 200, Plus 1000, enterprise 2000 points/second). A single query has a maximum cost, and oversized queries fail with `MAX_COST_EXCEEDED`. Read the actual `throttleStatus` instead of hard-coding bucket values.
- **REST is legacy.** It has been legacy since 2024-10-01, and new public apps must be GraphQL-only from 2025-04-01. Its limit is 40 requests per app per store per minute, replenishing at 2 per second, with `429` and `Retry-After`; responses carry `X-Shopify-Shop-Api-Call-Limit`. Do not start new work on it.
- **Tokens are credentials.** The access token goes in `X-Shopify-Access-Token`; the client secret never ships to a browser or extension. Store tokens encrypted, scope them least-privilege, and never log them. Online tokens inherit the staff member's permissions, so cache per user.
- **Expiring offline tokens are the direction of travel.** Public apps must use them; apps created on or after 2026-12-01 must too. Non-expiring public-app tokens face delisting on 2027-01-01 and rejected requests from 2027-04-01. Implement refresh with the rotating refresh token.
- **Webhooks are untrusted input.** Verify `X-Shopify-Hmac-Sha256` as base64 HMAC-SHA256 of the raw body with the client secret using a timing-safe comparison. Capture the raw body before JSON parsing. Dedupe with `X-Shopify-Webhook-Id`; use `X-Shopify-Event-Id` to correlate deliveries of one merchant action. Shopify retries failures and does not guarantee ordering.
- **Metafields are typed and owned.** A metafield is namespace + key + type + value. App-owned data uses the reserved `$app` namespace in GraphQL (`app` in TOML); merchant-owned data uses non-reserved namespaces; app-data metafields live on the `AppInstallation`. Create definitions for validation and set `admin`, `storefront` and `customerAccount` access deliberately.
- **Pagination has hard limits.** Pages hold at most 250 resources. The 25,000-object pagination cap (counts saturate at 25,001) applies to the Storefront/Liquid GraphQL API, not the Admin GraphQL API, which supports higher limits for merchant workflows; use bulk operations for large Admin exports. A deep scan of a changing list is not a snapshot; sort by a stable key and reconcile.
- **Bulk jobs are asynchronous and bounded.** A bulk mutation JSONL input is capped at 100 MB and must finish within 24 hours; a query supports up to five connections with nesting depth two. Concurrency limits differ by API version. Enable bulk access for the app first.
- **Version-dependent advice.** Field names, scope names, token lifetimes, bulk concurrency and rate-limit numbers change between versions. Confirm the pinned version and the current docs before quoting one.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Treating HTTP 200 as success | Mutation returned data but nothing changed | Check top-level `errors` and `userErrors`; re-read the object |
| Missing scope | `ACCESS_DENIED` or REST `403` | Compare declared with granted scopes; add the minimum scope and reinstall |
| Throttling ignored | `THROTTLED` / `MAX_COST_EXCEEDED` | Reduce selection or page size, back off, read `throttleStatus`, bulk-export if needed |
| Version fall-forward | Behavior differs from the pinned docs | Compare requested version with `X-Shopify-API-Version`; update the pin |
| Unsafe webhook trust | Forged or replayed delivery processed | Verify HMAC on the raw body, dedupe IDs, reject non-200 expectations |
| Webhook used as truth | Missing or out-of-order updates | Add a reconciliation job keyed on `updated_at` |
| Pagination drift | Duplicate or skipped nodes during a scan | Stable `sortKey: ID`, cursor-driven loop, bounded retries |
| Bulk job silently failed | Status never completes or URL absent | Poll status, inspect `partialDataUrl`, verify access and JSONL size |
| Metafield collision | Another app overwrote a value | Use the `$app` namespace for owned data; define access explicitly |
| Token expiry surprise | Background job gets `401` | Read `expires_in`, refresh with the rotating refresh token, retry once |
| Stale REST habit | New feature works only in GraphQL | Migrate the call; do not add REST endpoints to new public apps |

Record the exact request, version, shop, error code and correlation/request ID when reporting a blocked integration. Redact tokens, customer data and payload secrets.

## Verification and completion criteria

Use the project's tooling and distinguish **passed**, **failed** and **not run**:

- **Schema/query validation:** the query or mutation validates against the pinned GraphQL schema, and every mutation requests its error field.
- **Cost evidence:** a representative request returns `extensions.cost` with `requestedQueryCost`, `actualQueryCost` and `throttleStatus`; a deliberately large query is rejected or trimmed as expected.
- **Scope evidence:** `currentAppInstallation.accessScopes` lists every scope the feature uses and nothing beyond the justified set.
- **Pagination test:** a full scan with a stable sort visits each fixture exactly once and terminates on `hasNextPage: false`; an invalid cursor is handled.
- **Webhook test:** a correctly signed fixture is accepted and an altered body or signature is rejected with `401`; a duplicate delivery ID is skipped.
- **Bulk test:** a small query and a small mutation complete, the JSONL parses line by line, and a failed run surfaces its status.
- **Error matrix:** throttled, denied, invalid input, not found and empty result paths are each exercised.
- **Auth lifecycle:** an expiring offline token refreshes before expiry, and a revoked token yields `401` without a retry loop.

Complete when the version is pinned, scopes and token type are justified, every mutation checks errors and user errors, throttling and pagination are bounded, webhooks are verified and reconciled, and unverified paths are listed. A query that ran once against a live store is not a test suite.

## Related first-party skills

Load only what the task needs.

| Skill | Load when | Boundary |
|---|---|---|
| `shopify` | The task is broad or platform selection is unresolved | Family entry point |
| `shopify-apps` | The app shell, extensions, Functions, CLI, review or billing is involved | App packaging |
| `shopify-hydrogen` | A storefront consumes the same data | Storefront rendering |
| `api-design-graphql` | The schema, connections or mutation conventions need general review | Generic GraphQL design |
| `api-design-webhooks` | Delivery, retry and idempotency patterns are the question | Generic webhook design |
| `authentication-authorization` | Your own service must authorize users or tenants | Your app's policy |
| `ecommerce`, `ecommerce-catalog`, `ecommerce-orders` | Platform-neutral commerce invariants matter | Generic commerce |
| `security-secrets`, `security-web-security` | Credential storage or endpoint hardening dominates | Security review |
| `testing-integration`, `observability` | A test harness or telemetry is missing | Name the gap; do not invent |

## External recommendations

None. No Shopify recommendation is registered in `catalog/external-skills.yaml`, and Shopify's bundled Hydrogen skills cover the storefront toolkit, not the Admin API. First-party fallback: this skill, its references and the official Shopify documentation listed below. Never copy or bundle external skill content.

## Sources

Accessed 2026-12-09. Shopify API version `2026-10`.

- Shopify, *GraphQL Admin API reference*, API version 2026-10: https://shopify.dev/docs/api/admin-graphql
- Shopify, *REST Admin API reference* (legacy since 2024-10-01): https://shopify.dev/docs/api/admin-rest
- Shopify, *About Shopify API versioning*: https://shopify.dev/docs/api/usage/versioning
- Shopify, *GraphQL Admin API rate limits*: https://shopify.dev/docs/apps/build/apis/graphql-admin/rate-limits
- Shopify, *Perform bulk operations with the GraphQL Admin API*: https://shopify.dev/docs/apps/build/apis/graphql-admin/bulk-operations/queries
- Shopify, *Bulk import data with the GraphQL Admin API*: https://shopify.dev/docs/apps/build/apis/graphql-admin/bulk-operations/imports
- Shopify, *Paginating results with GraphQL*: https://shopify.dev/docs/api/usage/pagination-graphql
- Shopify, *About webhooks*: https://shopify.dev/docs/apps/build/webhooks
- Shopify, *Verify webhook deliveries*: https://shopify.dev/docs/apps/build/webhooks/verify-deliveries
- Shopify, *Access tokens*: https://shopify.dev/docs/apps/build/authentication-authorization/access-tokens
- Shopify, *About app authentication*: https://shopify.dev/docs/apps/build/authentication-authorization
- Shopify, *Shopify API access scopes*: https://shopify.dev/docs/api/usage/access-scopes
- Shopify, *About metafields*: https://shopify.dev/docs/apps/build/metafields

The dated register is [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Admin GraphQL](references/admin-graphql.md) | Designing queries and mutations, handling errors, GIDs, cost and pagination |
| [Auth and webhooks](references/auth-and-webhooks.md) | Choosing a token type, managing scopes, subscribing to and verifying webhooks |
| [Bulk and limits](references/bulk-and-limits.md) | Running bulk jobs, tuning throttling, or comparing the legacy REST surface |
| [Failure modes](references/failure-modes.md) | A symptom needs a cause, evidence and a recovery path |
| [Sources](references/sources.md) | Confirming a version, endpoint or date behind a claim |
