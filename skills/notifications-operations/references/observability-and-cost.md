# Observability and cost

Two questions drive the design: "what is happening now?" and "what is this costing us?"

## Correlation

Give every logical notification an event key and carry it through producer, queue, worker, provider call and status update. Store the provider message ID alongside it. Then a support report ("I never got my code") can be answered with one lookup instead of an archaeology project.

## Golden signals per channel

| Signal | Why |
|---|---|
| Volume by class | Detects runaway sends and silent drops |
| Success by error class | Distinguishes transient from permanent |
| Latency (enqueue → accepted) p50/p95 | User-visible delay |
| Queue depth and age | Backlog before it is a complaint |
| Invalid-token rate | Token hygiene |
| Suppression rate and backlog | Consent and deliverability |
| Duplicate detections | Idempotency health |
| Provider status | External dependency |

## Business signals

- Opt-out and complaint rate per stream.
- Open/click/action where available, labeled best-effort.
- Permission grant/denial rate (where measurable).
- Cost per channel and per stream.

## Alerting

Alert on symptoms users feel, with a threshold and an owner:

- Security/transactional latency above target.
- Queue age above threshold.
- Provider error rate above baseline.
- Complaint rate above a set level.
- Credential expiry approaching.
- Spend above a percentage of budget.

Avoid paging on CPU alone. Avoid alerts nobody owns.

## Cost model

| Channel | Main drivers | Levers |
|---|---|---|
| SMS | Segments, destination country, volume | Shorten text, verify numbers, cap, use only when necessary |
| Email | Volume, dedicated IP, event storage | Suppression, batching, retention |
| Push | Infrastructure, provider plan | Dedupe, batching, token pruning |
| In-app | Storage, realtime connections | Retention, grouping |

Track unit cost and monthly spend by stream. Set budgets, per-tenant quotas and hard caps. Alert before the cap, not after. Retries and duplicates are cost bugs; measure them.

## Dashboards

Keep a small set:

1. **System health:** volume, error class, latency, queue age per channel.
2. **User trust:** opt-out, complaint, duplicate, suppression.
3. **Cost:** spend by stream with a budget line.
4. **Single-message lookup:** by event key.

## Retention

Metrics and logs that contain identifiers need a retention policy. Prefer aggregate metrics for dashboards and short retention for detailed logs. Do not store full payloads longer than necessary.
