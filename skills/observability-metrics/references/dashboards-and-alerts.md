# Dashboards and alert rules

## When to load this reference

Load when building or reviewing a service dashboard, writing a recording rule or alert expression, choosing a rate window, or debugging a panel or alert that is empty, noisy or numerically wrong. SLO targets and paging policy come from `observability-reliability`; this reference supplies correct queries and alert mechanics.

## Dashboard layers

A service dashboard is a drill-down, not a gallery. Put the user-facing answer first.

| Layer | Question | Signals |
|---|---|---|
| Service overview | Are users getting errors or slow responses? | Request rate, error ratio, latency percentiles, SLO/budget status |
| Dependencies | Which downstream is contributing? | Per-dependency rate, errors, duration, saturation |
| Resources | What is limiting us? | Utilisation, saturation, queue depth, errors (USE) |
| Change and debug | What changed, and where do I look next? | Version/build info, deploy annotations, restart count, links to traces and logs |
| Capacity and cost | Are we near a limit or a budget? | Headroom, series/sample growth, retention pressure |

Each row answers one question. A panel that mixes units or plots a cause next to a symptom without labelling which is which makes the reader do arithmetic during an incident.

## RED and USE

| Method | Signal | Metric shape | Example query |
|---|---|---|---|
| RED | Rate | Counter of requests | `sum(rate(http_requests_total[5m]))` |
| RED | Errors | Counter by bounded error class | `sum(rate(http_requests_total{status_class="5xx"}[5m])) / sum(rate(http_requests_total[5m]))` |
| RED | Duration | Histogram of seconds | `histogram_quantile(0.95, sum by (le) (rate(http_request_duration_seconds_bucket[5m])))` |
| USE | Utilisation | Gauge ratio 0–1 | `1 - avg(rate(node_cpu_seconds_total{mode="idle"}[5m]))` |
| USE | Saturation | Gauge or queue depth | `max(queue_messages_ready)` or a bounded resource ratio |
| USE | Errors | Counter by resource | `sum(rate(node_disk_io_time_seconds_total[5m]))` is utilisation; use the device's error counter for errors |

RED is for the request path; USE is for the resource. A host dashboard that only shows CPU is not a USE dashboard, and a service dashboard that only shows CPU is not a RED dashboard.

## Query patterns that survive aggregation

```promql
# Error ratio: aggregate counters, then divide
sum(rate(http_requests_total{status_class="5xx"}[5m]))
/
sum(rate(http_requests_total[5m]))

# p95 from classic histogram buckets: keep le in the aggregation
histogram_quantile(0.95, sum by (le) (rate(http_request_duration_seconds_bucket[5m])))

# Missing series: alert on absence instead of plotting zero
absent_over_time(http_requests_total{job="orders"}[5m])
```

| Mistake | Why it is wrong | Correct form |
|---|---|---|
| `avg(http_request_duration_seconds{quantile="0.95"})` | Averages precomputed quantiles | Aggregate histogram buckets and use `histogram_quantile` |
| `rate(sum(http_requests_total)[5m:])` | Sums before rate; a reset in one series corrupts all | `sum(rate(http_requests_total[5m]))` |
| `sum(rate(...)) / sum(rate(...))` without `by` | Loses the dimension you wanted to compare | Add `by (job, route)` or aggregate deliberately |
| Histogram quantile without `le` | Buckets cannot be identified | `sum by (le)` |
| `rate` over 30 seconds with a 30-second scrape | Too few samples; noisy or empty | Use a window covering several scrapes |
| `irate` on a slow counter used for alerting | Looks at two points, resets `for` on spikes | Use `rate` for alerts; `irate` only for volatile graphs |
| `or vector(0)` everywhere | Hides a dead target as "zero errors" | Pair it with an `absent`/target-down alert |
| `topk` over an unbounded label | Expensive and dominated by IDs | Restrict labels and time range; aggregate first |

Rate windows: use a short window for a fast symptom and a long window for a slow one, but keep the window at least several scrape intervals. A 5-minute window at a 1-minute scrape is a reasonable default for service rates; the exact choice depends on the scrape interval and the decision latency. Record the window next to the panel.

Put expensive or repeated expressions in recording rules so dashboards and alerts share one definition. A recording rule is part of the interface: name it, own it and test it.

## Panel hygiene

- One unit per axis, and one rate window per row. Do not put latency and request rate on a dual axis.
- Label the y-axis with the unit; convert to a human unit in the panel, not in the metric.
- Show distributions as a heatmap; a p95 line hides a bimodal tail.
- Annotate deploys, feature-flag changes and known incidents so a step change is explainable.
- Bound template variables to low-cardinality labels. A `user_id` or raw-path variable is a cardinality and privacy problem.
- Link each symptom panel to the trace search and log query for the same service and time window.
- Mark panels that are diagnostic rather than alerting, and remove panels nobody has opened in a quarter.

## Alert anatomy

```yaml
groups:
  - name: orders-api
    rules:
      - alert: OrdersApiHighErrorRatio
        expr: |
          sum(rate(http_requests_total{job="orders-api",status_class="5xx"}[5m]))
          /
          sum(rate(http_requests_total{job="orders-api"}[5m]))
          > 0.05
        for: 10m
        labels:
          severity: page
          team: orders
          runbook_url: https://runbooks.example/orders-api/high-error-ratio
        annotations:
          summary: "Orders API error ratio above 5%"
          description: "{{ $value | humanizePercentage }} of requests failed for 10m."
```

Design rules:

- **Alert on a symptom with an owner.** Page on user-visible error ratio, latency or batch freshness. Keep cause metrics for the dashboard.
- **Make the alert actionable.** Link a runbook that says what to check and what to do. An alert without an action is a notification, not an alert.
- **Use `for` for noise, not for severity.** A duration delays every alert equally; it does not detect a total outage faster than a partial one. For SLOs, use the multi-window burn-rate shape supplied by `observability-reliability`.
- **Handle missing data.** A target that stops reporting looks like zero errors. Add `absent`/`absent_over_time` or a dead-man's-switch alert for the pipeline itself.
- **Group and inhibit.** Group related alerts by service and cluster, and inhibit cause alerts when a dependency is already paging. Verify the installed Alertmanager's grouping, `group_wait`, `group_interval`, `repeat_interval` and inhibition semantics.
- **Keep severities few.** Page, ticket, and informational are enough for most teams; every extra tier is a routing decision nobody remembers.
- **Test the rule.** Use the backend's rule tests with synthetic series; assert firing and non-firing cases, and exercise one alert through routing to the named destination.

A multi-window burn-rate expression has the shape:

```promql
(slo:error_ratio:rate1h > 14.4 * 0.001)
and
(slo:error_ratio:rate5m > 14.4 * 0.001)
```

The `14.4`, the SLO and the windows are examples from SRE practice; the owner sets them. This skill checks that the recording rules, label joins and short/long window logic are correct.

## Verification checklist

- [ ] The first dashboard screen answers "healthy, failing, saturated" without editing a query.
- [ ] Every ratio aggregates counters before dividing; every percentile keeps `le`.
- [ ] The rate window is recorded and is several scrapes long.
- [ ] Missing series has an explicit alert or an explicit zero decision.
- [ ] Each alert names an owner, severity and runbook, and has a tested firing case.
- [ ] Grouping and inhibition prevent duplicate pages for one cause.
- [ ] Dashboard and rule definitions are versioned and reviewed like code.
- [ ] Every panel's unit and legend match the metric's contract.

## Sources

- Prometheus, *Alerting* (alert on symptoms, few alerts, capacity and metamonitoring), https://prometheus.io/docs/practices/alerting/ — accessed 2026-12-07.
- Prometheus, *Query functions* (`rate`, `histogram_quantile`, `absent`), https://prometheus.io/docs/prometheus/latest/querying/functions/ — accessed 2026-12-07.
- Prometheus, *Histograms and summaries* (aggregation and quantile error), https://prometheus.io/docs/practices/histograms/ — accessed 2026-12-07.
- Google SRE, *The Site Reliability Workbook*, ch. 5 "Alerting on SLOs" (multi-window, multi-burn-rate; precision, recall, detection and reset time), https://sre.google/workbook/alerting-on-slos/ — accessed 2026-12-07.
- Google SRE, *The Site Reliability Workbook*, ch. 4 "Monitoring" (purposeful metrics, testing alerting logic), https://sre.google/workbook/monitoring/ — accessed 2026-12-07.
- OpenTelemetry, *Semantic conventions for HTTP metrics* (request duration and status attributes), https://opentelemetry.io/docs/specs/semconv/http/http-metrics/ — accessed 2026-12-07.
