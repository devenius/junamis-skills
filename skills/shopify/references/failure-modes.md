# Shopify failure modes and recovery

## Version and API failures

| Failure | Symptom | Recovery |
|---|---|---|
| Version fiction | A field or mutation quoted that the detected version does not have | Read the version from the URL or SDK, open the matching reference docs, and downgrade the advice or state the upgrade prerequisite. |
| Fall-forward mismatch | Response behavior differs from the pinned version | Compare `X-Shopify-API-Version` with the requested version; update the pin and retest. |
| Release-candidate in production | Unstable behavior from `2027-01` or `unstable` | Pin the latest stable version and move off the candidate. |
| Deprecated field removal | A previously working query now errors | Check the changelog, migrate to the documented replacement, and rerun the query. |

## Credential and trust failures

| Failure | Symptom | Recovery |
|---|---|---|
| Private token in client | Token visible in bundle, logs or a mobile app | Rotate it immediately, move the call server-side, and add a bundle or environment check. |
| Admin token in the storefront | A shopper-reachable request can change merchant data | Remove it, rotate it, and scope any replacement to the server. |
| Missing buyer IP | Throttling, weak bot protection or unauthenticated checkout for private requests | Forward the host's trusted header (`oxygen-buyer-ip`, `CF-Connecting-IP`, `x-forwarded-for`, `Fly-Client-IP`). |
| Untrusted buyer IP | A spoofed header defeats the protection | Read only a header the hosting provider sets and customers cannot control. |
| Customer data in logs | PII or tokens in request logs | Redact, purge, and reduce retention. |

## Commerce and data failures

| Failure | Symptom | Recovery |
|---|---|---|
| Client-computed totals | Cart display disagrees with checkout | Render Shopify's totals and format `MoneyV2`; never sum prices in the browser. |
| Duplicate mutation or webhook | Double fulfillment, charge or inventory change | Idempotency key, event dedupe and a monotonic state guard; verify HMAC on webhooks. |
| Unsigned webhook accepted | Forged event mutates data | Verify HMAC before parsing, reject stale timestamps, and never trust the body alone. |
| Unsafe bulk operation | Large catalog or price change with no rollback | Snapshot first, stage on a development store, use bulk operations, and plan a reverse operation. |
| Metafield or filter error | Query returns an error instead of silently ignoring an invalid filter | Validate definitions and operators before filtering; never fall back to an unfiltered export. |
| Market not applied | Wrong currency, language or availability | Resolve the market server-side, declare the context variables, and use the `@inContext` directive. |

## Decision and process failures

| Failure | Symptom | Recovery |
|---|---|---|
| Headless by default | A theme would meet the requirement but costs less | State the build and run cost of headless and get explicit acceptance. |
| Wrong surface | Admin advice for a storefront task | Re-read the task and credentials; restate the surface and child. |
| Checkout rebuilt | Custom card collection | Stop; keep checkout on Shopify and use supported extensibility. |
| Rate-limit storm | Repeated throttle errors after retries | Stop retrying, read the limit metadata, queue and back off, cache repeated reads. |
| App delisting risk | Unsupported resources still called near the deadline | Migrate before the deadline and verify with the Dev Dashboard alerts. |
| Blocked by missing access | Cannot reproduce or query | Report `blocked`, name the missing store, channel, scope or reproduction, and the smallest decision needed. |

## Reporting blocked work

Say that the work is blocked, not done. Include the detected version, the exact request or query, the error code and request ID, what was already tried, and the one decision or credential needed to continue. Never claim a live-store, checkout or payment result that was not observed.
