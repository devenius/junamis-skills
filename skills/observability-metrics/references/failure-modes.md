# Metric failure modes and recovery

## When to load this reference

Load when an endpoint returns no metrics, a scrape fails, a series disappears, a percentage or percentile is impossible, a dashboard is blank, an alert never fires or fires constantly, or the metric store is slow or expensive. Diagnose from the endpoint to the query before changing instrumentation or deleting data.

## Triage order

1. **Endpoint:** Is `/metrics` reachable, authenticated and returning a body? Check route, network policy and status code.
2. **Content type:** Does the response declare a supported type? Newer Prometheus versions fail a scrape with a missing or invalid `Content-Type`.
3. **Parse:** Does a single scrape parse? Look for duplicate `TYPE`, malformed labels, an unescaped newline or a missing `+Inf` bucket.
4. **Series:** Is the expected metric present with the expected labels? A metric with labels is not exported until it has been observed.
5. **Target:** Is the target `up`, within its sample limit, and not dropped by relabelling or a collector filter?
6. **Query:** Does the selector match the actual label values? Check `job`, `instance`, route template, status class and time range.
7. **Arithmetic:** Is the type right, the unit right, the aggregation order right and the window long enough?
8. **Backend:** Is the sample stale, the remote write behind, retention expired, or the query too expensive?
9. **Consumer:** Is the dashboard or alert using an old name, a dead variable or a stale rule file?

## Symptom to first check

| Symptom | First check | Usually means |
|---|---|---|
| Endpoint returns 404 | Framework route registration | The metrics handler is not mounted on the path being scraped |
| Scrape fails with a content-type error | Response header and registry type | Missing/invalid `Content-Type`, or a proxy rewrote it |
| Scrape parses but no custom metric | Observation path and labels | The metric was never observed, or a label value differs from the selector |
| Counter appears to reset constantly | Process restarts or duplicate writers | Multiple processes write the same series, or the counter is recreated per request |
| Error ratio above 100% or negative | Numerator/denominator mismatch | Different label sets, double counting, or `rate` applied to a gauge |
| p95 below every instance's p95 | Quantile aggregation | Precomputed summary quantiles were averaged |
| p95 jumps after a deploy | Bucket layout or unit change | New buckets, milliseconds versus seconds, or a renamed metric |
| Dashboard blank after rename | Query and recording rule names | Old metric name or label still referenced |
| One metric dominates memory | Label cardinality | An identifier, raw path or free text became a label |
| Alert never fires | Rule loaded, expression, `for`, missing data | Rule file not reloaded, selector matches nothing, or `for` longer than the incident |
| Alert fires constantly | Threshold, window, cause-based alert | Too-sensitive threshold, short window, or alerting on a cause |
| Exemplar link missing | Registry type, backend, sampling | Prometheus text format, no exemplar storage, or the trace was sampled out |

## Failure catalogue

| Failure | Symptom | Recovery | Prevention |
|---|---|---|---|
| Duplicate registration | Process throws at startup or exposes conflicting series | Use one registry and one metric instance per name; check for hot reload or test harnesses | Metric module owns construction; no per-request registration |
| Counter used as gauge | Values decrease, rates are nonsense | Change the type and rename if the meaning changed | Type review in the instrumentation test |
| Unit mismatch | Constant 1000× error | Standardise on seconds/bytes; rename and cut over queries | Unit in the name and a review checklist |
| Missing series on a new label value | One route or tenant has no data | Observe the expected label set at startup or accept absence explicitly | Zero-initialise known sets; alert on absence |
| Stale series | Old value persists after a target dies | Add absence alerts and check staleness handling | `up`/`absent` coverage |
| Cardinality explosion | Scrape and query slow, memory grows | Drop or bucket labels, aggregate in the collector, add a series budget | Label review before merge |
| Histogram bucket mismatch | Quantiles incomparable across instances or time | Use one layout; migrate with a new metric name | Bucket layout is part of the contract |
| Missing `+Inf` | `histogram_quantile` returns `NaN` | Fix the exporter or client configuration | Parse and assert one histogram in CI |
| Wrong rate window | Noisy or empty graph | Use a window covering several scrapes | Record the window beside the query |
| `rate` after `sum` | Reset in one series corrupts the total | `sum(rate(...))`, never `rate(sum(...))` | Query review and unit tests with synthetic series |
| Alert on a cause | Pages for CPU while users are fine | Alert on the symptom; keep the cause for diagnosis | Alert review against user impact |
| Flapping alert | Page and resolve repeatedly | Add `for`, use long/short windows, group and inhibit | Rule tests with noisy synthetic series |
| Rule not loaded | Alert never fires despite the condition | Check rule files, reload, and rule evaluation health | Config-as-code and a rule-loaded check |
| Dashboard rot | Panels reference dead metrics or labels | Update queries, add a review date, test dashboards in CI | Name and label migration plan |

## Worked diagnosis: p95 jumps after a deploy

1. Confirm the jump is in the query, not the graph: run the expression for one route and one time range, then compare with the per-instance series.
2. Check the metric name, unit and bucket boundaries before and after the deploy. A move from milliseconds to seconds or a changed bucket layout explains a step change.
3. Verify the query keeps `le` through `sum` and uses `histogram_quantile` once, after aggregation.
4. Compare the histogram count with the request counter. If the counts diverge, the observation path changed or some requests bypass it.
5. If the layout changed, keep the old metric for the retention window, update dashboards and alerts, then remove it. Do not merge incompatible buckets.

## Safe recovery rules

- Do not delete or reset the time-series database to fix a query. Repair the query or add a new metric; deleting history destroys evidence.
- Do not rename a label or metric in place without a migration window. Keep the old and new series, update consumers, then retire the old one.
- Do not silence an alert during an incident without a ticket, an owner and a review time. Silencing is not diagnosis.
- Do not raise scrape frequency or retention to compensate for a bad query or excessive cardinality. Fix the design first.
- Do not claim a dashboard or alert works because the YAML or JSON loads. Exercise it with synthetic or real series.

## Reporting blocked work

Say what was inspected, which check could not run, what evidence is missing, the remaining risk, the exact access or decision needed, and whether the work is complete, partially verified or blocked. Example: "The endpoint parses and the series are present in the local scrape, but the central backend is not reachable, so the recording rule and alert routing remain unverified."

## Verification and completion criteria

- The failing layer is named, and a synthetic scrape or query reproduces the symptom before the fix.
- The endpoint parses with the installed backend's expected content type.
- The metric type, unit, labels and bucket layout match the contract.
- The query returns the expected value on synthetic series, including a reset and a missing-series case.
- The rule fires and does not fire on the tested cases; one alert reached the named destination.
- Cardinality is measured against the budget, and no unbounded label was introduced.
- Every unverified layer is listed with the missing evidence and owner.

## Sources

- Prometheus, *Exposition formats* (content types, parsing rules, histogram requirements), https://prometheus.io/docs/instrumenting/exposition_formats/ — accessed 2026-12-07.
- Prometheus, *Query functions* (`rate`, `increase`, `histogram_quantile`, `absent`; reset and extrapolation behaviour), https://prometheus.io/docs/prometheus/latest/querying/functions/ — accessed 2026-12-07.
- Prometheus, *Histograms and summaries* (aggregation and interpolation errors), https://prometheus.io/docs/practices/histograms/ — accessed 2026-12-07.
- Prometheus, *Alerting* (symptom-based alerting and metamonitoring), https://prometheus.io/docs/practices/alerting/ — accessed 2026-12-07.
- Google SRE, *The Site Reliability Workbook*, ch. 4 "Monitoring" (testing alerting logic), https://sre.google/workbook/monitoring/ — accessed 2026-12-07.
- prom-client, *README* (registries, content types, default metrics and cluster aggregation), https://github.com/siimon/prom-client — accessed 2026-12-07.
