# Metric types, units and histograms

## When to load this reference

Load when choosing between a counter, gauge, histogram, summary or native histogram; when a percentile or average looks wrong; when mapping a client library or OpenTelemetry instrument to Prometheus exposition; or when defining bucket boundaries, units and temporality.

## Type selection

| Need | Type | Rules | Typical example |
|---|---|---|---|
| Count of events since process start | Counter | Monotonic; may reset on restart; name ends `_total`; use `rate`/`increase` | `http_requests_total` |
| Current value that can rise or fall | Gauge | Last sampled value; no `rate`; use `delta`, `deriv` or `avg_over_time` | `queue_messages_ready` |
| Distribution over time | Histogram | Bucketed counts; aggregatable; quantiles computed at query time | `http_request_duration_seconds` |
| Precomputed quantiles | Summary | Client-side sliding window; not aggregatable; quantiles fixed at instrumentation | legacy latency summaries |
| Efficient distribution at scale | Native histogram | Composite samples; dynamic exponential buckets; requires full-stack support | Go/Java native histograms |

Choose a counter unless the value must decrease. A "total" that is computed by summing gauge samples will reset, drift or double count. Choose a histogram when several instances or labels must be aggregated; choose a summary only when aggregation is impossible and the quantile error is acceptable.

## Units and naming

| Quantity | Base unit | Suffix | Avoid |
|---|---|---|---|
| Time | seconds | `_seconds` | Milliseconds, minutes, mixed units |
| Size | bytes | `_bytes` | Bits, kilobytes, megabytes |
| Ratio | 0–1 | `_ratio` where a suffix is used | Percent 0–100 in the same metric |
| Count | none | `_total` for a counter | Type words such as `_counter` or `_gauge` |
| Temperature | celsius | `_celsius` | Kelvin unless absolute temperature is required |
| Information | bytes | `_bytes` | Encoding-dependent units without a name |

Prometheus naming guidance: a single-word application or domain prefix, one unit and one quantity per metric, base units, a unit suffix, and `_total` for accumulating counts. Metric names are part of the query interface; renaming breaks dashboards and alerts even when the new name is better.

## Histogram mechanics

A classic histogram named `http_request_duration_seconds` exposes:

```text
http_request_duration_seconds_bucket{le="0.1"}   ...
http_request_duration_seconds_bucket{le="0.5"}   ...
http_request_duration_seconds_bucket{le="+Inf"}  ...
http_request_duration_seconds_sum                ...
http_request_duration_seconds_count              ...
```

The buckets are cumulative: each `le` count includes all smaller observations, and `+Inf` must equal `_count`. A histogram without `+Inf` is invalid for `histogram_quantile`.

Correct percentile aggregation:

```promql
histogram_quantile(
  0.95,
  sum by (le) (rate(http_request_duration_seconds_bucket[5m]))
)
```

Wrong:

```promql
avg(http_request_duration_seconds{quantile="0.95"})   # summary quantiles are not aggregatable
avg(rate(http_request_duration_seconds_bucket[5m]))   # averaging buckets destroys the distribution
```

`histogram_quantile` interpolates within the bucket that contains the quantile. The error is bounded by bucket width, not by the number of samples. Put boundaries around the values that matter: if the SLO is 300 ms, a bucket at 0.3 s gives an exact fraction; a single wide bucket gives a plausible-looking but coarse estimate. Bucket layout changes make old and new series incomparable, so migrate with a new metric name and a query cutover.

For a native histogram, aggregate first and pass the composite samples directly:

```promql
histogram_quantile(0.95, sum by (job) (rate(http_request_duration_seconds[5m])))
```

Use `histogram_fraction(lower, upper, ...)` for the fraction of observations in a range, and `histogram_count`/`histogram_sum` or `histogram_avg` for count, sum and mean. Native histograms are recommended by current Prometheus documentation, but client, server, remote-write and query support must all be verified; a classic histogram ingested as a native histogram with custom buckets (NHCB) is a server-side option, not a client feature.

## Client and exposition mapping

`prom-client` 15.x exposes `Counter`, `Gauge`, `Histogram`, `Summary`, `Registry` and `collectDefaultMetrics`. Newer documentation may publish the same client under a different package name; discover the installed package and version from the lockfile before assuming an import path.

```js
import client from 'prom-client';

const httpDuration = new client.Histogram({
  name: 'http_request_duration_seconds',
  help: 'HTTP request duration in seconds',
  labelNames: ['method', 'route', 'status_class'],
  buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5],
});

const end = httpDuration.startTimer({ method: req.method, route: req.route.path });
res.on('finish', () => end({ status_class: String(Math.floor(res.statusCode / 100)) + 'xx' }));
```

- `collectDefaultMetrics` adds runtime metrics; it collects on scrape, not on an interval.
- A metric with labels is not exported until observed at least once; `zero()` can initialise expected label sets for histograms.
- `register.metrics()` returns the exposition string; `register.contentType` or the registry constants select Prometheus text versus OpenMetrics.
- OpenMetrics enables `# EOF`, unit metadata and exemplars; the registry type must match across merged registries.
- Cluster or worker aggregation must use the client's aggregator; otherwise each worker exposes only its own counters.

OpenTelemetry instruments map approximately as: Counter → monotonic Sum, UpDownCounter → non-monotonic Sum/gauge, Gauge → Gauge, Histogram → Histogram or ExponentialHistogram. OTLP Sums and Histograms carry delta or cumulative temporality; Prometheus ingestion normally expects cumulative, so a collector conversion may be required. `StartTimeUnixNano` is what makes resets and gaps interpretable.

For HTTP, current semantic conventions use `http.server.request.duration` in seconds with recommended explicit boundaries `[0.005, 0.01, 0.025, 0.05, 0.075, 0.1, 0.25, 0.5, 0.75, 1, 2.5, 5, 7.5, 10]`. Older instrumentations emitted `http.server.duration` in milliseconds. Verify the installed semantic-convention version and the `OTEL_SEMCONV_STABILITY_OPT_IN` setting; do not mix old and new names in one dashboard without a deliberate migration.

## Exemplars

An exemplar attaches a trace ID and value to a counter or histogram observation, letting a spike link to a trace. Use them when the registry uses OpenMetrics, the backend stores exemplars, and trace sampling is high enough that the link is useful. Exemplars are sampled and bounded; they do not replace trace instrumentation and they are not a metric label.

## Checklist

- [ ] The instrument matches the direction and aggregation of the value.
- [ ] The unit is a base unit and appears in the name.
- [ ] A counter ends `_total`; a histogram has `+Inf`.
- [ ] Aggregation preserves `le`; no summary quantile is averaged.
- [ ] Bucket boundaries cover the decision threshold and the observed range.
- [ ] The client, server and query layer agree on native-histogram support.
- [ ] The semantic-convention version and stability opt-in are recorded.
- [ ] A rename has a migration plan and a query cutover date.

## Sources

- Prometheus, *Metric types* (counter, gauge, histogram, summary, native histogram), https://prometheus.io/docs/concepts/metric_types/ — accessed 2026-12-07.
- Prometheus, *Histograms and summaries* (aggregation, interpolation, quantile error, native histograms), https://prometheus.io/docs/practices/histograms/ — accessed 2026-12-07.
- Prometheus, *Metric and label naming* (base units and suffixes), https://prometheus.io/docs/practices/naming/ — accessed 2026-12-07.
- Prometheus, *Query functions* (`histogram_quantile`, `histogram_fraction`, `histogram_count`/`histogram_sum`), https://prometheus.io/docs/prometheus/latest/querying/functions/ — accessed 2026-12-07.
- OpenTelemetry, *Metrics Data Model* (instruments, temporality, histogram and exponential histogram, exemplars), https://opentelemetry.io/docs/specs/otel/metrics/data-model/ — accessed 2026-12-07.
- OpenTelemetry, *Semantic conventions for HTTP metrics* (`http.server.request.duration`, seconds, boundary advisory), https://opentelemetry.io/docs/specs/semconv/http/http-metrics/ — accessed 2026-12-07.
- prom-client, *README* (metric classes, bucket generators, content types, default metrics), https://github.com/siimon/prom-client — accessed 2026-12-07.
