# Quotas, billing and monitoring

Figures checked 2026-12-08. Re-verify in the console before relying on them.

## Plans

- **Spark**: free tier with hard limits. Some products or features are
  unavailable.
- **Blaze**: pay as you go. Required for outbound network on some services,
  many functions, and higher quota. Budgets alert but do not cap spend.

## Firestore quota (free tier)

| Resource | Free quota |
|---|---|
| Stored data | 1 GiB |
| Document reads | 50,000/day |
| Document writes | 20,000/day |
| Document deletes | 20,000/day |
| Outbound transfer | 10 GiB/month |

Exactly one free database per project. Quotas reset daily around midnight
Pacific time. TTL deletes, PITR, backups and restores are billed features.

## Firestore hard limits that shape design

- 1 MiB per document; 10 MiB per API request.
- 500 field transformations per document per commit.
- Transaction 270 s, 60 s idle.
- 40,000 index entries per document.
- 200 composite indexes without billing, 1000 with billing.
- Rules: 256 KB source, 250 KB compiled.

## What drives cost

- Number of documents read by list queries and listeners.
- Rules `get()`/`exists()` calls (each is a read).
- Writes, deletes and index updates.
- Storage growth and backups.
- Functions invocations, compute time, egress.
- Hosting bandwidth.

A single unbounded `onSnapshot` on a large collection can dominate a bill.

## Monitoring

Watch:

- Firebase console usage dashboards per product.
- Google Cloud billing reports and budget alerts.
- Function error rate, invocation count, execution time and cold starts.
- Auth error codes (quota, invalid token, provider misconfiguration).
- Hosting traffic and 4xx/5xx.
- Crashlytics/analytics for client-side failures.

Set a monthly budget with alerts at several thresholds. Alerts are
notification-only; they do not stop usage.

## Guardrails

- Bound queries and listeners; paginate.
- Cap function `maxInstances`.
- Add rate limits on callable/HTTP functions.
- Use App Check where supported.
- Cache reads at the edge or client where correctness allows.
- Review indexes and remove unused ones.
- Review retention and TTL for stored data.

## Capacity planning

Estimate from measured behavior: reads per screen, writes per action,
invocations per event, bytes per document. Multiply by expected users and
compare with quota. Do not invent benchmark numbers; measure in a staging
project and state the assumptions.

## Incident signals

| Signal | First check |
|---|---|
| Sudden read spike | New listener or unbounded query |
| Write failures | Quota exhausted or rules denial |
| Function errors | Logs, dependency outage, timeout |
| High latency | Cold starts, region mismatch, index missing |
| Bill jump | Egress, invocations, storage, retries |

Record the observed numbers, the window and the suspected change. Escalate to
`reliability-incident-response` for a real outage and `cloud-cost` for deep
cost analysis.
