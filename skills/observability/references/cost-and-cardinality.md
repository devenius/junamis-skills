# Cost, cardinality and retention

## When to load this reference

Load this when volume, active series, sampling, retention or the observability bill is the constraint, or when a new label, attribute or log field could increase cost. It supplies a decision method, not a vendor price list.

## 1. Know what the bill measures

Observability cost is rarely one number. Ask the backend owner which units apply.

| Cost driver | Unit to inspect | Grows with | Lever |
|---|---|---|---|
| Metric ingestion | Samples per second or active series | Series count × scrape or push frequency | Remove labels, aggregate, reduce frequency |
| Log ingestion | Bytes or events per second | Request volume × events per request × event size | Reduce fields, levels, duplicates, sampling |
| Trace ingestion | Spans per second or bytes | Requests × spans per trace × attributes | Sampling, span reduction, attribute trimming |
| Storage | Bytes × retention | Volume × retention × replication | Retention tiers, compression, downsampling |
| Query | Scanned bytes, query count or concurrency | Dashboard refresh, ad hoc queries, wide time ranges | Pre-aggregation, recording rules, query limits |
| Egress | Bytes leaving a region or vendor | Cross-region export, vendor transfer | Local processing, regional endpoints |

Normalise the billing unit before comparing vendors; "per host" and "per gigabyte" answer different questions.

## 2. Cardinality

A time series is identified by its metric name and label set. Every unique combination is a new series, even if the value is identical.

```text
http_requests_total{service="checkout",status="500"}   -> one series
http_requests_total{user_id="<unique>"}                -> one series per user
```

| Dimension | Bounded? | Suitable as a metric label? | Better home |
|---|---|---|---|
| HTTP status class | Yes | Yes | Metric label |
| Route template (`/orders/{id}`) | Usually | Yes, if the route set is bounded | Metric label |
| Raw URL with identifiers | No | No | Trace attribute or log field |
| User, account or email | No | No | Log or trace, with access control |
| Request ID, trace ID | No | No | Trace or log correlation field |
| Error message or stack | No | No | Log event, grouped by class |
| Tenant | Sometimes | Only with a known bound and a cost decision | Aggregated metric or per-tenant view |
| Region, zone, instance | Bounded | Yes | Metric label |

Cardinality is multiplicative; one unbounded user dimension makes the whole set unbounded. Estimate the product before approving a label.

### Cardinality controls

| Control | Effect | Risk |
|---|---|---|
| Remove the label | Largest reduction | Loses the ability to split the metric |
| Aggregate or roll up | Keeps the question at lower resolution | Cannot drill into the removed dimension |
| Bucket values | Bounds an otherwise open set | Bucket boundaries must match the question |
| Allowlist known values | Prevents accidental explosion | New legitimate values are dropped until updated |
| Drop at collection | Saves pipeline and storage cost | Silent loss if not monitored |
| Move to logs or traces | Preserves detail without series growth | Query cost and access control move with it |
| Sample events | Reduces volume | Rare events may disappear; record the policy |

Reject a bad label at the schema or pull-request boundary, not after ingestion.

## 3. Log and trace volume

### Logs

- Count events per request, not only bytes per day. One debug line per query can dominate a high-throughput service.
- Prefer structured fields over a long formatted message; the same information is cheaper to index and query.
- Log at the level useful in steady state; make debug opt-in with a bounded duration.
- Deduplicate retries and health checks, and exclude secrets and personal data at the source.
- Use retention tiers: recent data for debugging, older data only for regulation or investigation.

### Traces

- Span count per request is a design choice. Instrument boundaries that answer causality questions, not every function.
- Attribute size matters. Large payloads, SQL text and headers increase cost and often carry sensitive data.
- Head sampling is cheap but cannot guarantee that errors are kept; tail sampling can, at the cost of a stateful tier. Record which policy is in force.
- Sampling must preserve enough of the failing and slow population to diagnose incidents. A uniform low rate can make a rare failure invisible.
- Relate trace volume to the number of requests and the sampling rate, and state the resulting confidence.

### Metrics

- Prefer a histogram or a small set of buckets over per-value labels.
- Do not add a label for a dimension that is only needed in an ad hoc investigation; use logs or traces.
- Recording rules and pre-aggregation reduce query cost but add storage and pipeline complexity.
- Short-lived labels such as pod name or build ID can create churn; decide whether the question needs them.

## 4. Retention tiers

Retention is a product decision, not a storage default.

| Tier | Typical use | Query expectation | Policy question |
|---|---|---|---|
| Hot | Active incident diagnosis, SLO evaluation | Fast, full resolution | How many days does on-call actually need? |
| Warm | Recent trend and weekly review | Slower, possibly downsampled | Which questions need full resolution? |
| Cold / archive | Audit, legal, long-term trend | Restore or batch query | What requires retention, and for how long? |
| Deleted | Data past its policy | None | Who approves deletion, and how is it verified? |

For each signal, record the retention period, reason and owner. Retention without a reason is cost; deletion without verification is a compliance risk. Legal holds and audit requirements override cost optimization; the security or privacy owner decides them.

## 5. Estimate before changing

Use observed volume, not a guess.

```text
metric series  = distinct label combinations × metrics in the family
samples/second = series × scrape or push frequency
log bytes/day  = requests/day × events/request × average event bytes
trace spans/day = requests/day × spans/request × sampling rate
storage        = ingest volume × retention × replication factor
```

Worked method:

1. Take a measured baseline for one representative service and one day.
2. Break it down by signal and by the dimensions the bill uses.
3. Multiply by the number of services, replicas or tenants only where the driver actually scales that way.
4. Compare the result with the backend's reported usage; explain the gap.
5. State the assumption and the confidence. Do not present an estimate as a bill.

If usage is not attributable, say so and propose the needed tags instead of inventing an allocation.

## 6. Governance

| Gate | Question | Artifact |
|---|---|---|
| New signal | Which question does it answer, and who owns it? | Signal record |
| New label or attribute | Is it bounded, permitted and necessary? | Schema review |
| New dashboard | Who uses it in an incident or review? | Dashboard owner |
| New alert | What action does it trigger, and who is on call? | Alert rule and runbook |
| Retention change | What policy or cost justifies it? | Retention decision |
| Access change | Who needs the data, and at what scope? | Access review |
| Quarterly review | What is unused, duplicated or over-retained? | Cost and usage report |

Make the gate cheap: a short template in the pull request beats a separate approval meeting. Reject unbounded dimensions at review, not after ingestion.

## 7. Cost review checklist

- [ ] The billing unit and the current usage are known.
- [ ] Cost is attributed to a service, team or tenant where possible.
- [ ] High-cardinality dimensions have an owner and a bound.
- [ ] Log volume per request and per level is known.
- [ ] Trace sampling policy and its blind spots are recorded.
- [ ] Retention per signal has a reason and an owner.
- [ ] Unused dashboards, alerts and duplicate collection are queued for removal.
- [ ] The next review date and the person accountable are recorded.
- [ ] Cost reduction did not silently remove the evidence needed for an SLO or an audit.

## Sources

- Prometheus, *Metric and label naming* (accessed 2026-12-07; high-cardinality warning): https://prometheus.io/docs/practices/naming/
- OpenTelemetry, *Sampling* (accessed 2026-12-07; head, tail and cost trade-offs): https://opentelemetry.io/docs/concepts/sampling/
- OpenTelemetry, *Semantic Conventions* (version 1.45.0, accessed 2026-12-07; attribute and metric definitions): https://opentelemetry.io/docs/specs/semconv/
- Google SRE, *The Site Reliability Workbook*, "Implementing SLOs" (accessed 2026-12-07; measurement and retention context): https://sre.google/workbook/implementing-slos/
- OWASP Cheat Sheet Series, *Logging* (referenced 2026-12-07; sensitive-data exclusion): https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html
