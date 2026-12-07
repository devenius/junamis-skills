# Cardinality and metric naming

## When to load this reference

Load when adding or reviewing a label, naming a metric, estimating series growth, investigating a slow or expensive metric store, or deciding how to keep per-tenant and per-route detail without exploding the index.

## Series identity and the cardinality product

A time series is identified by its metric name plus every label pair. The number of series for one metric is the product of the distinct values of its labels (plus histogram bucket series):

```text
series ≈ method(5) × route(40) × status_class(5) = 1,000
add user_id(100,000)                           = 100,000,000
```

The product is the point. A label that looks harmless in isolation can multiply every other series on the metric. Histograms multiply again: a classic histogram with 12 buckets contributes roughly 14 series per label set (`_bucket` × 12, plus `_sum` and `_count`).

| Change | Apparent cost | Actual effect |
|---|---|---|
| Add `status_class` (5 values) | Small, useful | 5× series; usually worth it |
| Add `route` template (40 values) | Moderate | 40× series; usually worth it |
| Add raw URL path | "We need to see the endpoint" | Unbounded; every ID becomes a series |
| Add `user_id` or `tenant_id` | "For debugging" | Unbounded and often personal; use logs or traces |
| Add `error_message` | "To see the failure" | Unbounded free text; use a bounded `error.type` |
| Add `trace_id` | "To link the trace" | Unbounded and useless as a label; use an exemplar |
| Add `pod_name` to a per-pod metric | Looks like standard practice | Multiplies by churn; aggregate and keep instance identity in logs |
| Add a 12-bucket histogram | "More precision" | ~14× the label-set series; bound the bucket count |

## Bounded and unbounded labels

| Label kind | Examples | Verdict |
|---|---|---|
| Bounded enum | `method`, `status_class`, `region`, `queue`, `operation`, `outcome` | Safe if the enum is closed and reviewed |
| Bounded template | `http.route` (`/orders/:id`), gRPC method, dependency name | Safe if the framework supplies the template, not the raw path |
| Bounded classification | `error.type` from a documented list, `retryable` | Safe; keep the list small and versioned |
| Unbounded identifier | user ID, email, order ID, session ID, trace ID, IP, device ID | Never a metric label |
| Free text | error message, SQL, URL query, user agent, file path | Never a metric label |

When the detail is needed for diagnosis, put it in logs or traces and keep a bounded dimension in metrics. If a tenant must be isolated, use a per-tenant metric store or recording rule, not an unbounded shared label.

## Naming

Use a stable grammar:

```text
<namespace>_<subsystem>_<thing>_<unit>[_total]
```

| Good | Why |
|---|---|
| `orders_api_http_request_duration_seconds` | Namespace, subsystem, quantity, base unit |
| `orders_api_http_requests_total` | Counter suffix; unit-less accumulating count |
| `orders_api_queue_depth` | Gauge of a current depth; no unit suffix needed for a count |
| `orders_api_build_info{version="..."}` | Info metric carries metadata in a bounded label |

| Bad | Problem |
|---|---|
| `http_request_duration_ms` | Non-base unit; dashboards and SLO comparisons drift |
| `request_latency` | No namespace, no unit, ambiguous quantity |
| `http_requests_by_method_total` | Label name embedded in the metric name |
| `orders_api_errors_total{type="..."}` with unbounded type | Cardinality explosion in the error dimension |
| `orders_api_request_count` | Looks like a counter but lacks `_total`; ambiguous type |
| `orders_api_cpu` | No unit or quantity; `_ratio` or `_seconds_total` is clearer |

Label names are lower snake case, describe one dimension, and must not be reserved by the exposition format. `le` belongs to histogram buckets and `quantile` to summaries; do not reuse either for another purpose. Avoid putting a unit in a label name; put it in the metric name.

## Label budget worksheet

Fill this in before merging instrumentation:

| Metric | Labels | Distinct values | Series estimate | Budget | Owner |
|---|---|---|---|---|---|
| `orders_api_http_requests_total` | method, route, status_class | 5 × 40 × 5 | 1,000 | 2,000 | orders |
| `orders_api_http_request_duration_seconds` | method, route, status_class, 12 buckets | 1,000 × 14 | 14,000 | 20,000 | orders |
| `orders_api_queue_depth` | queue, priority | 8 × 3 | 24 | 50 | platform |
| `orders_api_jobs_total` | job, outcome | 20 × 4 | 80 | 200 | orders |

Set the budget from the backend's capacity and cost, not from a universal number. Review any metric that exceeds its budget at instrumentation time, not after the store slows down.

## Enforcement points

- **Application:** pre-bind label sets; validate route templates; map unknown values to `_OTHER` or `unknown`; never pass user input straight into a label.
- **Client library:** default labels apply to every metric in a registry; keep them few and bounded. A per-process label is useful for debugging but multiplies series across replicas.
- **Scrape configuration:** `metric_relabel_configs` can drop, keep or replace labels after the target is scraped. Use it to remove a vendor-added high-cardinality label or to normalise an environment label. `labeldrop` and `labelkeep` must not make series non-unique.
- **Scrape limits:** where the installed Prometheus version supports them, `sample_limit`, `label_limit`, `label_name_length_limit` and `label_value_length_limit` bound a target's output. A limit of zero means no limit; an unset limit is not protection.
- **Collector:** aggregate away instance and pod identity, drop unused metrics, and cap tenant dimensions before remote write.
- **Backend:** retention and series limits protect the store, but they are the last line, not a design.

A relabel rule can drop a known noisy label with `metric_relabel_configs` and `action: labeldrop`. Verify that the remaining labels still uniquely identify the series: dropping a distinguishing label makes series collide, and the store will reject or merge them unpredictably.

## Auditing cardinality

Use the backend's own metrics and queries against a non-production or read-only endpoint:

- Count active series by metric name and sort descending; the top ten explain most growth.
- Compare series counts before and after a release, a tenant onboarding or a label change.
- Inspect the highest-cardinality label values for one metric; a long tail of unique values is the signal.
- Watch scrape sample counts and scrape duration per target; a target that grew quietly will show up there.
- Check retention and remote-write queue metrics for cost pressure.

These queries can be expensive on a large store; bound the time range and use a replica where possible.

## Failure modes

| Failure | Symptom | Recovery |
|---|---|---|
| Unbounded label | Series and memory grow with traffic | Drop or bucket the label, add a budget and a review gate |
| Histogram bucket explosion | One metric dominates series count | Reduce buckets or use native histograms with verified support |
| Relabel collision | Two series become identical or ingestion errors | Restore the distinguishing label or aggregate explicitly |
| Rename without migration | Dashboards and alerts go blank | Keep the old metric during a cutover, update queries, then remove |
| Tenant label in a shared store | One tenant's cardinality affects everyone | Per-tenant isolation or a capped, aggregated dimension |
| Error text as a label | Millions of one-off series | Use a bounded `error.type`; put text in logs |

## Checklist

- [ ] Every label is bounded and has a documented value set or template source.
- [ ] The series estimate is written down and compared with a budget.
- [ ] Histogram bucket count is justified by the decision threshold.
- [ ] No identifier, free text, IP, tenant or trace ID is used as a label.
- [ ] The name follows the grammar and carries the base unit and `_total` where applicable.
- [ ] Relabel rules preserve series uniqueness.
- [ ] A cardinality query exists and is compared at release time.

## Sources

- Prometheus, *Metric and label naming* (prefix, single unit, base units, high-cardinality warning), https://prometheus.io/docs/practices/naming/ — accessed 2026-12-07.
- Prometheus, *Metric types* (series produced by histograms and summaries), https://prometheus.io/docs/concepts/metric_types/ — accessed 2026-12-07.
- Prometheus, *Configuration* (`metric_relabel_configs`, scrape limits), https://prometheus.io/docs/prometheus/latest/configuration/configuration/ — accessed 2026-12-07.
- OpenTelemetry, *Metrics Data Model* (attributes, streams and aggregation), https://opentelemetry.io/docs/specs/otel/metrics/data-model/ — accessed 2026-12-07.
- Google SRE, *The Site Reliability Workbook*, ch. 4 "Monitoring" (status labels and purposeful metrics), https://sre.google/workbook/monitoring/ — accessed 2026-12-07.
