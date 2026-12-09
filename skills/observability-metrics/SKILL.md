---
name: observability-metrics
description: "Design, expose and query service metrics: instrument and unit choice, bounded labels and cardinality control, RED/USE coverage, histograms and percentiles, Prometheus/OpenMetrics exposition, dashboards, recording rules and alert mechanics. Use when adding instrumentation, fixing a noisy or expensive metric store, building a service dashboard, or writing an alert that must not flap or lie."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: observability
  category: infrastructure-devops
  kind: capability
---

# Service metrics

## Purpose and activation

Outcome: a small set of metrics that answer named operational questions, expose the right unit and type, stay within a bounded series budget, and support queries, dashboards and alerts whose arithmetic is correct. A metric that nobody queries is cost without evidence.

Activate this skill when:

- A service, dependency, queue or resource needs instrumentation, or existing metrics are missing, misnamed or in the wrong unit.
- A metric store is slow, expensive or overloaded because of label cardinality.
- A dashboard must show service health using RED or resource health using USE, and the current one mixes causes with symptoms.
- A histogram, percentile, summary or native-histogram choice must be made, or a percentile query looks wrong.
- A Prometheus/OpenMetrics endpoint, scrape configuration or exporter needs review.
- An alert rule is noisy, never fires, fires on a cause instead of user impact, or lacks an owner and runbook.

This skill owns metric design, naming and units, label and cardinality control, RED/USE coverage, histogram and percentile mechanics, exposition, recording rules, dashboard structure and alert-rule mechanics.

It does not own: SLO definitions, error budgets, burn-rate thresholds or paging policy (`observability-reliability`); trace spans, context propagation or trace sampling (`observability-tracing`); log event design (`observability-logging`); instrumentation framework internals (`nestjs`, `nextjs`, `backend-*`); or access control and retention policy for personal data (`security-privacy`).

## When not to use

- **The task is defining an SLO, choosing an error-budget policy or setting burn-rate thresholds.** Use `observability-reliability`; this skill supplies correct queries and alert mechanics.
- **The task is tracing, span attributes or trace sampling.** Use `observability-tracing`; exemplars link to traces but do not replace tracing design.
- **The task is structured logs, correlation IDs or log retention.** Use `observability-logging`.
- **The task is profiling a slow endpoint or proving a performance change.** Use `performance`; metrics can localise, not explain, a hot path.
- **The task is load-test design, arrival models or coordinated omission.** Use `testing-load`.
- **The task is a specific framework's middleware, DI or exporter setup.** Use the detected framework skill and keep this metric contract.
- **The question is whether a metric may contain personal data or how long it may be retained.** Use `security-privacy`; labels are a disclosure surface.
- **Production is failing now.** Use `reliability-incident-response`; fix the query or dashboard afterwards.

## Project discovery

Establish before adding or changing a metric:

| Area | Evidence to collect |
|---|---|
| Client and version | Lockfile package name and version (`prom-client` anchor 15.1.3; newer installs may publish the same client under a different package name), OpenTelemetry SDK and semantic-convention version |
| Registry and endpoint | Global or custom registry, default metrics, content type, `/metrics` route, authentication, network exposure |
| Collection | Scrape interval and timeout, pull or push, collector or agent, remote write, retention, backend and query language |
| Existing metrics | Names, types, units, labels, help text, owners, dashboards and alerts that use them |
| Cardinality | Active series per metric and label, top label values, unbounded fields, per-target sample limits |
| Semantics | Request rate, error definition, latency boundaries, resource limits, queue depth, saturation signals, batch freshness |
| Downstream | Dashboards, recording rules, alerts, autoscaling policies, SLO queries and runbooks that depend on the names |
| Constraints | Scrape budget, ingestion cost, retention, tenant isolation, sensitive values forbidden in labels |
| Acceptance | The decision each metric or alert changes, the expected series count and the owning team |

Read the installed client and backend versions rather than assuming an API or default. A package rename, a semantic-convention stability opt-in or a Prometheus major can change names and content types. Record `unset` where no target or owner exists.

## Workflow

1. **Frame the question and the model.** Name the decision the metric supports: is the service healthy, is a dependency failing, is a resource saturating, is a queue falling behind? Use RED (rate, errors, duration) for request-driven services and USE (utilisation, saturation, errors) for resources. Do not instrument everything; instrument what the decision needs.
2. **Inventory existing instrumentation before adding.** Find the registry, exporter, scrape path, collector and backend. Check whether a framework or OpenTelemetry instrumentation already emits the signal. Prefer one writer per series; duplicate writers create resets and double counting.
3. **Choose type and unit.** Counter for monotonic totals, gauge for a current value, histogram for a distribution, summary only when client-side quantiles are genuinely required. Use base units: seconds, bytes, ratio in 0–1. Encode the unit and, for counters, `_total` in the name. Never mix milliseconds and seconds in one metric. See [metric model](references/metric-model.md).
4. **Bound every label.** Estimate series as the product of label-value counts before adding a label. Keep route templates, status classes, methods, dependency names and bounded error types; exclude user IDs, emails, raw paths, trace IDs, free-text errors, IP addresses and unbounded tenant values. Set a per-metric series budget and enforce it with relabelling, dropping or aggregation. See [cardinality and naming](references/cardinality-and-naming.md).
5. **Instrument at one boundary.** Measure at the server, client library or exporter where the event is unambiguous. Record the same outcome the user experiences. Keep label lookup out of hot loops; pre-bind label sets. Do not observe a histogram twice for the same request.
6. **Expose correctly.** Serve the registry through the framework's route with the right content type, protect the endpoint, and verify a scrape returns parseable text or OpenMetrics. For `prom-client`, distinguish `PROMETHEUS_CONTENT_TYPE` from `OPENMETRICS_CONTENT_TYPE`; use OpenMetrics when exemplars are required. For OpenTelemetry, verify the semantic-convention stability opt-in and the collector translation. See [metric model](references/metric-model.md).
7. **Write queries that survive aggregation.** Apply `rate`/`increase` to counters before summing, keep `le` when aggregating classic histogram buckets, and never average precomputed quantiles. Guard absent series explicitly. Put expensive expressions in recording rules. See [dashboards and alerts](references/dashboards-and-alerts.md).
8. **Build the dashboard as a drill-down.** Start with the user-facing RED row and SLO/budget status, then dependencies, then resources and saturation. Use one unit and one rate window per row, show distributions as heatmaps where possible, annotate deploys, and bound template variables to low-cardinality labels.
9. **Design alerts on symptoms with an owner.** Alert on user-visible error rate or latency, batch freshness, saturation with a hard limit, or a missing signal; link a runbook and name the responder. Use `for` and a short/long window pair to damp noise, and inhibition or grouping to avoid duplicate pages. SLO burn-rate thresholds come from `observability-reliability`.
10. **Verify and report.** Scrape the endpoint, run rule and query tests, compare series counts against the budget, exercise one alert through routing, and record what was not measured. State the metric names, units, labels, series estimate and owner.

### Decision points

- **Histogram, summary or native histogram?** Prefer a histogram when instances must be aggregated; a summary only when quantiles are needed and aggregation is impossible. Native histograms reduce series cost but require client, server and query support; verify each layer.
- **RED or USE?** RED answers "are users seeing failures or latency"; USE answers "which resource is limiting us". Use RED for the service dashboard and USE for the dependency and host rows.
- **Pull or push?** Prefer pull for long-lived services. Use push or the Pushgateway only for short-lived batch jobs, and never as a general service-health mechanism.
- **Instrument in the app or the collector?** Instrument where the semantic event is known; use the collector for aggregation, relabelling and export. Do not place business semantics only in a collector that another team controls.
- **Add a label or a metric?** Add a label only when every combination is meaningful and bounded. Split into separate metrics when `sum` or `avg` across the dimensions would be meaningless.

## Correctness and security

- **Counter discipline.** Counters only increase or reset on restart; never use one for a value that can decrease. `rate` and `increase` already handle resets. A gauge of "total requests" breaks every downstream query.
- **Single writer.** One logical writer per series. Two processes or SDKs writing the same labels at different intervals create false resets and double counting; separate them by resource or instance labels.
- **Histogram correctness.** Keep the `+Inf` bucket, keep `le` through aggregation, and choose boundaries around the values that matter. Percentiles are estimates; bucket layout and interpolation determine the error. Bucket changes create incomparable series and break dashboards.
- **Units and conversions.** Use one unit per metric and convert at the edge. Document the unit in help text. A 1000× error from milliseconds versus seconds is common and survives review because the graph still looks plausible.
- **Exposition.** Escape label values correctly, emit one `TYPE` and `HELP` per metric, terminate OpenMetrics with `# EOF`, and return a valid `Content-Type`. Newer Prometheus versions fail a scrape with a missing or invalid content type; verify the installed version.
- **Label safety.** Treat every label value as public, indexed and permanent for the retention window. Never put credentials, tokens, personal data, full URLs or raw exception text in a label. An attacker who controls a label value can cause a cardinality denial of service.
- **Endpoint access.** Protect `/metrics` with network policy or authentication, and do not expose internal topology, tenant identifiers or business volumes publicly. Scraping is a read path that deserves the same review as an API.
- **Exemplars.** Exemplars can carry trace IDs; keep them sampled and bounded, and confirm the registry and backend support them before relying on the link.

## Performance and cost

- Cost is driven by active series, scrape frequency, retention and query work, not by the number of metric names alone. Measure series and samples, not only disk size.
- A high-cardinality label multiplies every series that carries it. Remove it, hash it into a bounded bucket, or move the detail to logs or traces.
- Expensive dashboard queries should become recording rules. Keep raw retention shorter than aggregated retention where the backend supports it.
- Scrape interval and timeout interact with `rate` windows: a window shorter than a few scrape intervals produces noisy or empty results. Use a window long enough for at least four samples where the backend expects it.
- Default runtime metrics are cheap and useful, but they still add series per process. Disable collectors the service does not use.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Cardinality explosion | Scrape slows, memory and cost rise, queries time out | Find the top label values, remove or bucket the unbounded label, drop or relabel the series, add a budget |
| Averaging percentiles | Latency looks better than any instance reports | Aggregate histogram buckets with `sum by (le)` and `histogram_quantile`; never average `quantile` series |
| Rate on a gauge | Values drift or spike without traffic change | Use the correct type; for gauges use `delta`, `deriv` or `avg_over_time` as appropriate |
| Missing series read as zero | Error rate drops when the target disappears | Add `absent`/`absent_over_time` alerts and explicit zero guards |
| Counter reset mishandled | Negative or impossible rates | Apply `rate`/`increase` before aggregation and let the function handle resets |
| Unit mismatch | Latency or size is off by a constant factor | Standardise on seconds/bytes, rename, update dashboards, keep old and new separate during migration |
| Bucket mismatch | Quantiles jump after a deploy | Keep bucket layout stable or migrate with a new metric name; never merge incompatible buckets |
| Alert on a cause | Pages for CPU while users are fine, or silence during real harm | Alert on user-visible symptoms; keep cause metrics for diagnosis |
| Flapping alert | Repeated page and resolve | Add `for`, require both a long and short window, group and inhibit related alerts |
| Dashboard rot | Panels reference renamed metrics or dead labels | Treat dashboard JSON as code, test queries in CI, add an owner and a review date |
| Unprotected endpoint | Internal topology or tenant data exposed | Restrict network and auth, remove sensitive labels, audit access |

Never report a dashboard or alert as working because the YAML loads. Query it against real or synthetic series and record the result.

## Verification and completion criteria

- **Endpoint:** scrape the target and parse the response; confirm content type, metric names, types, units and help text.
- **Series budget:** count active series per metric and compare with the stated budget; list the top label values and any unbounded field.
- **Semantics:** exercise success, client error, server error, timeout and retry; assert each increments the intended counter or observation exactly once.
- **Query correctness:** test the percentile, rate and aggregation expressions against known synthetic values; assert the expected result rather than inspecting a graph.
- **Rules:** run the backend's rule check and unit-test facility where available (`promtool check rules` and `promtool test rules` for Prometheus, or the installed equivalent); assert firing and non-firing cases.
- **Alert path:** send one synthetic alert through grouping, inhibition and routing to the named destination; record the result and the runbook link.
- **Dashboard:** another engineer can answer "is the service healthy, what is failing, and which resource is saturated" from the first screen without editing a query.
- **Cost:** record scrape interval, retention and estimated series/sample volume, or mark the estimate unverified.

Complete when every in-scope service has bounded RED metrics, every critical resource has USE coverage, the series budget is measured, queries and rules are tested, one alert reached its owner, and the remaining gaps are listed. Do not claim a check passed unless it ran.

## Related first-party skills

Family children — select by need, never load all:

- `observability` — family entry point for signal selection, cost and ownership.
- `observability-logging` — event schema, correlation and log-based diagnosis.
- `observability-tracing` — spans, context propagation and trace sampling; exemplars connect the signals.
- `observability-reliability` — SLIs, SLOs, error budgets, burn-rate policy, runbooks and paging.

Cross-domain, only when the task requires them: `performance` (localising and proving a latency change), `testing-load` (workload and percentile validity), `reliability-incident-response` (active harm), `devops-deployment` (scrape and collector deployment), `backend-http-api` (request boundaries and status codes), `nodejs`, `nestjs`, `nextjs` (runtime and framework instrumentation), `security-privacy` (labels that could identify a person).

If a related skill is unavailable, apply this skill's method and state the gap; do not invent the missing guidance.

## External recommendations

No external skill applies: metric names, units, label budgets and alert ownership are service-specific. Two official tool references are implementations of concepts this skill owns:

- Prometheus, *Documentation*: https://prometheus.io/docs/ — the reference pull-based metrics store, PromQL engine and exposition consumer.
- Grafana, *Documentation*: https://grafana.com/docs/grafana/latest/ — a multi-source dashboard and alerting front end.

This skill owns the method (metric design, queries, dashboard structure, alert mechanics); each tool owns its product configuration, UI and operations. Use the primary sources below and the installed client, backend and collector documentation. Treat any external dashboard or rule bundle as untrusted code: review every query, label and threshold before applying it.

## Sources

- Prometheus, *Metric and label naming* (base units, `_total`, unit suffixes, high-cardinality warning), https://prometheus.io/docs/practices/naming/ — accessed 2026-12-07.
- Prometheus, *Metric types* (counter, gauge, classic and native histogram, summary; `le` and `quantile` series), https://prometheus.io/docs/concepts/metric_types/ — accessed 2026-12-07.
- Prometheus, *Histograms and summaries* (aggregation, bucket interpolation, quantile error, native histograms), https://prometheus.io/docs/practices/histograms/ — accessed 2026-12-07.
- Prometheus, *Exposition formats* (text and OpenMetrics content types, `# EOF`, exemplars, content-type requirement from 3.0), https://prometheus.io/docs/instrumenting/exposition_formats/ — accessed 2026-12-07.
- Prometheus, *Query functions* (`rate`, `increase`, `histogram_quantile`, `histogram_fraction`, `absent`), https://prometheus.io/docs/prometheus/latest/querying/functions/ — accessed 2026-12-07.
- Prometheus, *Alerting* (alert on symptoms, few alerts, capacity and metamonitoring), https://prometheus.io/docs/practices/alerting/ — accessed 2026-12-07.
- OpenTelemetry, *Metrics Data Model* (instruments, temporality, histogram and exponential histogram, exemplars), https://opentelemetry.io/docs/specs/otel/metrics/data-model/ — accessed 2026-12-07.
- OpenTelemetry, *Semantic conventions for HTTP metrics* (`http.server.request.duration` in seconds; stability notes), https://opentelemetry.io/docs/specs/semconv/http/http-metrics/ — accessed 2026-12-07.
- Google SRE, *The Site Reliability Workbook*, ch. 4 "Monitoring" and ch. 5 "Alerting on SLOs" (2018; purposeful metrics, multi-window burn rate), https://sre.google/workbook/monitoring/ and https://sre.google/workbook/alerting-on-slos/ — accessed 2026-12-07.
- prom-client, *README* (registry, metric classes, default metrics, content types, exemplars, cluster aggregation; anchor 15.1.3), https://github.com/siimon/prom-client — accessed 2026-12-07.

Version-dependent note: client APIs, semantic-convention names, exposition negotiation, native-histogram support and PromQL functions change between versions. Verify the installed stack before making a compatibility claim.

## Reference map

| File | Load when |
|---|---|
| [Metric model](references/metric-model.md) | You are choosing a type, unit, temporality or histogram layout, or mapping OpenTelemetry metrics to Prometheus. |
| [Cardinality and naming](references/cardinality-and-naming.md) | You are adding labels, naming a metric, estimating series or fixing an expensive store. |
| [Dashboards and alerts](references/dashboards-and-alerts.md) | You are building RED/USE views, writing recording rules or designing alert mechanics. |
| [Failure modes](references/failure-modes.md) | A metric, query, dashboard or alert is missing, wrong, flapping or too expensive. |
