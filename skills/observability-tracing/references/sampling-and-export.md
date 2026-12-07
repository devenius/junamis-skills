# Sampling and export

## When to load this reference

Load this when trace volume or cost is a problem, when errors are missing from the backend, or when OTLP export, batching, the collector or backend choice is the task. Span design and propagation are in [context-and-spans.md](context-and-spans.md).

## 1. Decide what a trace is for

State the question the trace must answer before choosing a rate. A representative sample answers distribution questions; it does not reliably answer "why did this one order fail", so keep errors and outliers by policy rather than luck.

## 2. Head sampling

Head sampling decides at span start, before the trace exists.

| Sampler | Behaviour | Use |
|---|---|---|
| Always on | Record every trace | Low volume or short debugging window |
| Trace ID ratio | Deterministic fraction based on trace ID | Uniform representative sample |
| Parent-based | Follow the parent's sampled flag; apply a root sampler | Multi-service consistency |
| Parent-based ratio | Parent decision, ratio at the root | The usual production default |

Environment configuration in the JavaScript SDK:

```bash
export OTEL_TRACES_SAMPLER="parentbased_traceidratio"
export OTEL_TRACES_SAMPLER_ARG="0.1"
```

That records roughly 10% of root traces consistently across services; verify the installed default sampler.

Head sampling strengths: cheap, deterministic, consistent across hops, no state. Weakness: it cannot know whether a trace will contain an error or unusual latency.

## 3. Tail sampling

Tail sampling waits for spans, then decides using the whole trace.

| Policy | Keeps | Cost |
|---|---|---|
| `status_code` | Traces with `ERROR` status | Low |
| `latency` | Traces above a duration threshold | Low |
| `probabilistic` | A deterministic percentage | Low |
| `string_attribute` / `numeric_attribute` | Traces matching a tenant, route or flag | Low to medium |
| `rate_limiting` | Up to a spans-per-second budget | Low |
| `and` / `not` / `drop` / `composite` | Combined policy | Higher complexity |

Key settings in the Collector tail-sampling processor:

- `decision_wait` and `num_traces` control how long traces are held and how many fit in memory.
- `expected_new_traces_per_sec` sizes internal structures; `block_on_overflow` chooses wait versus eviction.
- `sample_on_first_match` can conflict with adjusted-count sampling; review it before enabling.

Operational constraints:

- **All spans of a trace must reach the same collector instance.** Use a trace-aware load balancer in front of a tail-sampling tier, or route by trace ID.
- The processor is stateful; memory, restart and scaling behaviour are part of the design.
- Traces dropped before the decision are lost. Watch `otelcol_processor_tail_sampling_sampling_trace_dropped_too_early` and removal age.
- Late spans can receive a different decision after the buffer evicts the trace. Size `decision_wait` and decision caches for the slowest producer.

## 4. Combine head and tail

A common production shape:

1. Head sampling at 10–50% protects the collector and network.
2. Tail sampling keeps all errors and slow traces from what arrives.
3. A rate limiter caps the final volume.

The tail sampler can only keep traces that survived head sampling. If errors must never be lost, raise the head rate for error-prone paths or sample at the tail only, and record both ratios.

Adjusted counts: divide span-derived aggregates by the effective rate, or use native metrics. Do not present sampled counts as exact request counts.

## 5. OTLP export

OTLP is the OpenTelemetry protocol. Defaults commonly used:

| Transport | Default endpoint | Signal path |
|---|---|---|
| OTLP/gRPC | `http://localhost:4317` | gRPC service, no path suffix |
| OTLP/HTTP | `http://localhost:4318` | `/v1/traces`, `/v1/metrics`, `/v1/logs` |

Environment variables:

| Variable | Purpose |
|---|---|
| `OTEL_EXPORTER_OTLP_ENDPOINT` | Base URL; HTTP signals append their path |
| `OTEL_EXPORTER_OTLP_TRACES_ENDPOINT` | Trace URL used as-is; no path is appended |
| `OTEL_EXPORTER_OTLP_PROTOCOL` | `grpc`, `http/protobuf` or `http/json` |
| `OTEL_EXPORTER_OTLP_HEADERS` | `key=value,key=value` authentication or tenant headers |
| `OTEL_EXPORTER_OTLP_COMPRESSION` | `gzip` |
| `OTEL_EXPORTER_OTLP_TIMEOUT` | Overall export timeout; default 10 s |
| `OTEL_SERVICE_NAME`, `OTEL_RESOURCE_ATTRIBUTES` | Resource identity |

mTLS uses `OTEL_EXPORTER_OTLP_CERTIFICATE`, `_CLIENT_KEY` and `_CLIENT_CERTIFICATE`.

The per-signal endpoint rule is a common trap: `OTEL_EXPORTER_OTLP_TRACES_ENDPOINT=http://collector:4318` sends to `http://collector:4318/`, not `/v1/traces`. Use the base variable when you want the path appended.

Security: use TLS, keep headers in a secret store, and verify the collector certificate. Never send production traces in clear text across an untrusted path.

## 6. Batching and backpressure

The batch span processor trades latency for fewer requests. Typical settings (verify the installed SDK):

| Setting | Environment variable | Effect |
|---|---|---|
| Schedule delay | `OTEL_BSP_SCHEDULE_DELAY` | How long spans wait before export |
| Max queue size | `OTEL_BSP_MAX_QUEUE_SIZE` | Spans buffered before new spans are dropped |
| Max export batch | `OTEL_BSP_MAX_EXPORT_BATCH_SIZE` | Spans per request |
| Export timeout | `OTEL_BSP_EXPORT_TIMEOUT` | Bound on one export attempt |

Rules:

- A full queue drops spans silently unless you monitor it. Enable SDK diagnostics or self-monitoring metrics where available.
- Size the queue for the outage you want to survive, not the average minute; a larger queue increases memory and shutdown flush time.
- Call `shutdown()` on `SIGTERM` before exit, and keep the export timeout shorter than the shutdown grace period.

## 7. Collector pipeline

```yaml
receivers:
  otlp:
    protocols:
      grpc:
        endpoint: 0.0.0.0:4317

processors:
  memory_limiter:
    check_interval: 1s
    limit_mib: 512
  batch: {}

exporters:
  otlp:
    endpoint: traces.example.internal:4317
    tls:
      insecure: false

service:
  pipelines:
    traces:
      receivers: [otlp]
      processors: [memory_limiter, batch]
      exporters: [otlp]
```

Adjust limits from measured memory, not a copied number. The collector is a production service: run more than one replica, monitor refused spans, queue depth and export errors, and roll out configuration changes like code.

## 8. Backend and cost decision

| Option | Strength | Cost and risk |
|---|---|---|
| Managed SaaS | Low operations, query UI, retention tiers | Per-ingest pricing, data residency, vendor query lock-in |
| Self-hosted (for example Tempo or Jaeger) | Control, object-storage economics, portability | You operate ingestion, storage, compaction and upgrades |
| Cloud-provider native | IAM and platform integration | Egress, quota, feature limits, migration friction |

Estimate before choosing: `bytes/day ≈ spans/second × average span bytes × 86,400`. At 500 spans/s and about 1 KB per span, volume is roughly 43 GB/day before sampling and 4.3 GB/day at 10%; multiply by retention and price, and add query and egress. This is illustrative arithmetic, not a benchmark.

Selection criteria: the questions the team actually asks, retention for incident review, correlation with logs and metrics, access and residency, cost at 2× volume, and exit path.

## 9. Checklist

- [ ] The sampling method and effective ratio are documented.
- [ ] Errors and slow traces are retained by policy, or the loss is accepted.
- [ ] All spans of a tail-sampled trace reach one collector.
- [ ] OTLP path, protocol, TLS and per-signal endpoint behaviour were tested.
- [ ] Batch queue, shutdown flush and collector memory limiting were exercised.
- [ ] Volume, cost, retention and access match the workload and privacy requirements.

## Sources

- OpenTelemetry documentation, *Sampling* (accessed 2026-12-07): https://opentelemetry.io/docs/concepts/sampling/
- OpenTelemetry documentation, *JavaScript — Sampling* (checked 2026-12-07; environment variables reflect the installed SDK): https://opentelemetry.io/docs/languages/js/sampling/
- OpenTelemetry specification, *OTLP exporter configuration* (stable; checked 2026-12-07): https://opentelemetry.io/docs/specs/otel/protocol/exporter/
- OpenTelemetry specification, *SDK environment variables* (checked 2026-12-07): https://opentelemetry.io/docs/specs/otel/configuration/sdk-environment-variables/
- OpenTelemetry Collector documentation, *Configuration* (checked 2026-12-07; component names depend on the distribution): https://opentelemetry.io/docs/collector/configuration/
- OpenTelemetry Collector Contrib, *Tail sampling processor* (beta; checked 2026-12-07): https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/processor/tailsamplingprocessor
- OpenTelemetry specification, *Probability sampling* (development; checked 2026-12-07): https://opentelemetry.io/docs/specs/otel/trace/tracestate-probability-sampling/
