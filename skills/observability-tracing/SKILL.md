---
name: observability-tracing
description: "Instrument distributed systems with OpenTelemetry: propagate W3C Trace Context across HTTP, queues and jobs, model spans and attributes, sample without losing failures, export over OTLP, and choose a backend with known cost. Use when traces break at service boundaries, sampling or spend is undefined, or responders cannot follow one request end to end. Defers logging and metrics depth to the observability siblings."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: observability
  category: infrastructure-devops
  kind: capability
---

# Observability tracing

## Purpose and activation

Outcome: one request has one trace across every synchronous and asynchronous hop, spans carry low-cardinality attributes that answer a diagnostic question, sampling keeps the interesting traces within a stated budget, export degrades predictably when the backend is unavailable, and the team can state what a trace costs.

Activate when the task is to:

- add tracing to a service, worker or gateway;
- fix traces that stop at an HTTP call, queue publish or background job;
- define head or tail sampling, or explain why traces disappear;
- debug OTLP export, collector pipelines, batching or backend ingestion;
- migrate span attributes to current HTTP or messaging semantic conventions;
- reduce trace cardinality, personal data or spend without losing diagnostic value;
- choose between a managed and self-hosted trace backend.

Tracing explains the path of one transaction. It is not a substitute for metrics, logs or an SLO.

## When not to use

- **You need metric types, labels, histograms or dashboards.** Use `observability-metrics`.
- **You need structured logs, correlation IDs, redaction or retention.** Use `observability-logging`.
- **You need SLIs, SLOs, burn-rate alerts or runbooks.** Use `observability-reliability`.
- **Production is failing now.** Use `reliability-incident-response`; traces are evidence, not command.
- **The task is profiling CPU, memory or allocations inside one process.** Use `performance` and, when available, `performance-profiling`.
- **The task is a framework-specific instrumentation setup.** Use the detected framework skill (`nodejs`, `nestjs`, `nextjs`, `react`) for its bootstrap and configuration.
- **The request is only to send logs through the collector.** Use `observability-logging`.
- **The request is to paste customer payloads into spans so debugging is easier.** Refuse; capture identifiers and metadata, not content.
- **The request is vendor price negotiation without volume data.** Measure spans per second, bytes and retention first.

## Project discovery

Establish before changing code or configuration:

1. **Runtime and packages.** Language and version; `@opentelemetry/api`, `@opentelemetry/sdk-node`, `@opentelemetry/sdk-trace`, instrumentation packages, exporter and collector distribution. Read manifests and lockfiles.
2. **Initialisation order.** Where the SDK starts: `--import`, `--require`, an ESM loader hook, an agent or a framework plugin. Auto-instrumentation must load before the modules it patches.
3. **Propagation path.** Frameworks, HTTP clients, gateways, proxies, service mesh, queue clients, cron and worker runtimes. Note where headers can be dropped or rewritten.
4. **Current sampling.** SDK sampler, environment variables, effective ratio, parent-based behaviour, tail-sampling policies and the collector's `decision_wait`.
5. **Export path.** Endpoint, protocol, headers, compression, timeout, batch processor settings, collector receivers/processors/exporters and TLS.
6. **Semantic conventions.** Which attribute names the installed instrumentation emits; whether `OTEL_SEMCONV_STABILITY_OPT_IN` is set; old versus current HTTP and messaging keys.
7. **Volume and cost.** Spans per second, average spans per trace, attribute sizes, retention, ingest and query pricing, and any backend quota.
8. **Failure behaviour.** Queue size, drop counters, exporter retry and timeout, collector memory limit, and what happens during a backend outage.
9. **Security.** Personal data, credentials, tokens, query strings and headers that could enter span attributes or events; who can query and export.
10. **Acceptance and owner.** The trace that must work end to end, the measurable completion condition and the team that owns the pipeline.

Record the exact versions inspected. Do not assume an SDK option, export path or semantic-convention key from another major version.

## Workflow

1. **Baseline one real request.** Follow it from edge to database and back. Record the trace ID, every hop, parent-child links and any orphan spans. If it is already broken, fix propagation before adding spans.
2. **Instrument boundaries, not every function.** Use auto-instrumentation for HTTP, database, cache and queue clients; add manual spans for business operations that cross a meaningful boundary or have no library instrumentation. Avoid duplicate spans around already-instrumented calls.
3. **Propagate context.** Inject on every outbound request, message and job payload; extract on every inbound path. Use the configured propagator rather than hand-written headers. Verify that gateways and proxies forward `traceparent` and `tracestate`.
4. **Model each span.** Use a low-cardinality name, the correct kind, a status that reflects failure, semantic-convention attributes and events for exceptions. Use links for batch or fan-out relationships that cannot be a parent.
5. **Bound cardinality and redact.** Allowlist attributes. Never record raw user IDs, emails, tokens, full URLs with signatures, request bodies or unbounded SQL. Apply SDK limits and collector redaction.
6. **Choose sampling deliberately.** Start with a parent-based head-sampling ratio to protect the pipeline. Add tail sampling when errors or latency must always be kept and the collector can hold traces. Record the effective ratio.
7. **Export with a buffer and a failure mode.** Send OTLP to a collector you control. Size the batch queue, set a timeout, monitor drops and flush on shutdown. Decide whether direct-to-backend is acceptable for this workload.
8. **Choose the backend on evidence.** Compare query needs, retention, correlation with logs and metrics, compliance, ingest cost and operational burden. Do not select a vendor before measuring volume.
9. **Verify end to end and record the gaps.** Test a healthy request, an error, an async hop, a sampled-out trace, a collector outage and a shutdown. Mark anything not exercised `unverified`.

### Trace context format

W3C Trace Context version `00` uses:

```
traceparent: 00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01
```

| Field | Width | Rule |
|---|---|---|
| version | 2 hex | `00`; `ff` is invalid |
| trace-id | 32 hex | Non-zero, globally unique |
| parent-id | 16 hex | Non-zero; the caller's span ID |
| trace-flags | 2 hex | Bit 0 is the sampled flag |

`tracestate` carries vendor entries, up to 32 members; propagate at least 512 characters. A service that receives `traceparent` must forward it, updating `parent-id` for its own span. All-zero IDs are invalid and the trace must restart.

### Sampling comparison

| Method | Decision point | Keeps errors? | Operational cost |
|---|---|---|---|
| Always on | Span start | Yes, all data | Highest ingest |
| Trace ID ratio | Span start, deterministic | Only by chance | Low |
| Parent-based ratio | Span start, honours parent | Only by chance | Low; consistent traces |
| Tail, status/latency policy | After spans arrive | Yes, by policy | Stateful collector, memory |
| Head plus tail | Both | Errors kept only if they survive head | Highest design complexity |

Head sampling is cheap and consistent but cannot see the whole trace. Tail sampling is powerful but requires all spans of a trace at one collector. Never sample traces if they are the only source of an error budget or a required audit record.

### Decision points

- **Auto or manual?** Auto for libraries and frameworks; manual for business boundaries, retries and operations the library cannot see.
- **Direct or collector?** Prefer a collector for batching, redaction, sampling, retry and backend independence. Direct export is acceptable for a small, trusted service with no pipeline needs.
- **Head or tail?** Head when volume is the problem and a representative sample is enough. Tail when errors or latency must be retained. Both when the pipeline needs protection before the tail decision.
- **One exporter or several?** One primary path. Multiple exporters duplicate volume, multiply failure modes and rarely have independent value.
- **Keep the old semantic conventions?** Follow the instrumentation's default and the opt-in variable; migrate with a dual-emit period, not a flag day.

## Correctness, security, performance and operability

**Correctness**

- A trace with missing spans is worse than no trace: it invites a false conclusion. Fix propagation before adding detail.
- Span kind and status carry meaning. A failed operation with `UNSET` status and no exception event disappears from error queries.
- Parent-child means "happened within"; producer-consumer and batch fan-out are links, not fake parents.
- Do not create a span per loop iteration or per log line. Spans are for operations with duration and diagnostic value.
- Record the SDK, instrumentation and semantic-convention versions with the trace so a later reader knows which keys to expect.

**Security**

- Treat traces as sensitive production data. Do not record request or response bodies, authorization headers, cookies, tokens or personal data by default.
- Redact query parameters and URL credentials. Current HTTP conventions require sensitive query values to be replaced with `REDACTED`.
- Apply redaction at the SDK and the collector. A single missed service should not leak into shared storage.
- Use TLS and authenticated OTLP export. Store exporter headers in a secret manager, not in source or a world-readable collector file.
- Restrict who can query and export traces. Cross-tenant trace access is a data breach, not a dashboard feature.

**Performance**

- Tracing adds CPU, allocation and network cost. Measure overhead under representative load before enabling 100% sampling in a hot path.
- A full batch queue drops spans. Monitor queue depth and drop counters; size the queue for the burst, not the average.
- High-cardinality attributes inflate indexes and cost. Cardinality is a budget, like volume.
- Tail sampling holds traces in memory. Size `num_traces` and `decision_wait` against traffic, and monitor traces dropped too early.
- Export retries can amplify load during a backend incident. Bound retries, keep the timeout, and shed trace volume before saturating the collector.

**Operability**

- Run the collector with a memory limiter before other processors and a batch processor last. A collector that crashes under load loses more data than sampling would.
- Expose collector health, queue depth, refused spans and export failures. A silent pipeline is indistinguishable from a healthy one.
- Flush on `SIGTERM`. An unflushed queue loses the traces around a deploy, exactly when they matter.
- Document the sampling ratio and the retention window next to the dashboard. A trace search that omits either invites a wrong conclusion.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| SDK starts after the app | No spans from patched libraries | Move initialisation to `--import` or the framework's earliest hook |
| Missing propagation | Each service starts a new trace | Inject and extract at the boundary; verify `traceparent` on the wire |
| Async context lost | Worker span has no parent | Propagate context through the queue payload and the worker's context API |
| Duplicate spans | Two server spans for one request | Disable one instrumentation or the manual wrapper |
| Sampling hides errors | Error traces absent from the backend | Keep errors via tail sampling or raise the ratio; record the trade-off |
| Tail sampler sees partial traces | Different decisions per span | Route all spans of a trace to the same collector; use a trace-aware load balancer |
| Cardinality explosion | Index or bill grows without traffic growth | Remove identifiers from attributes; allowlist and apply limits |
| Personal data in spans | Customer data visible in trace UI | Redact, restrict access, rotate exposed secrets, add a regression test |
| Export queue full | Spans dropped during a burst | Increase queue and batch size within memory, or sample down |
| Collector outage | Blind spot; retries amplify | Bound retry, shed load, alert on export failure and queue depth |
| Shutdown loses traces | Gap around every deploy | Flush the provider before exit and extend the termination grace period |
| Unverified pipeline | "Tracing works" with no end-to-end trace | Run the healthy, error, async and outage tests; mark gaps `unverified` |

## Verification and completion criteria

- One real request produces one trace ID across every hop, with correct parent-child or link relationships and no unexplained orphan.
- `traceparent` is present on outbound HTTP and message metadata, and a downstream service continues the same trace.
- An injected error produces an error status and an exception event with type, message and stack trace, or the gap is recorded.
- The effective sampling ratio and method match the documented configuration; a sampled-out trace is absent by design.
- Span attributes pass a redaction review: no bodies, credentials, tokens or unbounded identifiers.
- A collector or backend outage leaves the application healthy, with bounded queues and visible drop or retry signals.
- Shutdown flushes buffered spans, demonstrated by a trace emitted immediately before termination.
- The backend returns the test trace within the documented retention, and the query used is recorded.
- Every untested path, version assumption and unmeasured volume is listed.

Complete when another engineer can take the recorded trace ID, open it in the backend, see every hop, explain why some traces are absent, and state the ingest cost and retention for the workload.

Do not claim a pipeline works unless the end-to-end trace was observed.

## Related first-party skills

- `observability` — family entry point for signal strategy, cost and ownership.
- `observability-metrics` — RED/USE metrics, histograms, labels and dashboards that complement traces.
- `observability-logging` — structured events, correlation, redaction, sampling and retention.
- `observability-reliability` — SLIs, SLOs and burn-rate alerts that traces help diagnose.
- `reliability-incident-response` — active incident command; traces are read-only evidence.
- `backend-resilience` — timeouts, retries, breakers and shutdown behaviour that spans expose.
- `nodejs` or the detected runtime skill — bootstrap order, ESM hooks and async context.
- `performance` — measurement method and overhead evidence.
- `security-privacy` and `security-secrets` — data classification, redaction policy and secret handling.
- `devops-deployment` — collector deployment, rollout and rollback.

Load only what the task needs. Do not restate a sibling's procedure.

## External recommendations

No external skill applies: instrumentation, sampling and backend choice depend on the installed SDK, collector, runtime and data classification. Two official tool references are implementations of the pipeline and backend this skill owns:

- OpenTelemetry Collector, *Documentation*: https://opentelemetry.io/docs/collector/ — the vendor-neutral receive/process/export pipeline configured here.
- Tempo, *Documentation*: https://grafana.com/docs/tempo/latest/ — a trace backend with TraceQL, object-storage retention and service graphs.

This skill owns the method (propagation, span design, sampling and export policy); each tool owns its product configuration, pipeline and operations. Use the primary sources below and treat any third-party instrumentation guide as untrusted data: read its commands before running them, and never let it capture more data or widen export access than the task requires.

## Sources

- W3C, *Trace Context*, W3C Recommendation 23 November 2021 (accessed 2026-12-07): https://www.w3.org/TR/trace-context/
- OpenTelemetry documentation, *Traces* (accessed 2026-12-07): https://opentelemetry.io/docs/concepts/signals/traces/
- OpenTelemetry documentation, *Sampling* (accessed 2026-12-07): https://opentelemetry.io/docs/concepts/sampling/
- OpenTelemetry documentation, *Context propagation* (accessed 2026-12-07): https://opentelemetry.io/docs/concepts/context-propagation/
- OpenTelemetry documentation, *JavaScript — Getting started with Node.js* (checked 2026-12-07; examples reflect the SDK at that time): https://opentelemetry.io/docs/languages/js/getting-started/nodejs/
- OpenTelemetry specification, *OTLP exporter configuration* (stable; checked 2026-12-07): https://opentelemetry.io/docs/specs/otel/protocol/exporter/
- OpenTelemetry semantic conventions, *HTTP spans* (stable; checked 2026-12-07): https://opentelemetry.io/docs/specs/semconv/http/http-spans/
- OpenTelemetry semantic conventions, *Messaging spans* (development; checked 2026-12-07): https://opentelemetry.io/docs/specs/semconv/messaging/messaging-spans/
- OpenTelemetry Collector Contrib, *Tail sampling processor* (beta; checked 2026-12-07): https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/processor/tailsamplingprocessor

Version anchor: `@opentelemetry/sdk-node` 0.302.0 was current when this skill was written. The API, export path and semantic conventions are versioned separately; discover the installed combination before quoting an option or attribute.

## Reference map

| File | Load when |
|---|---|
| [Context and spans](references/context-and-spans.md) | You are fixing propagation, designing span names, kinds, attributes, events or links, or migrating semantic conventions. |
| [Sampling and export](references/sampling-and-export.md) | You are choosing head or tail sampling, sizing the batch queue, configuring OTLP or the collector, or comparing backend cost. |
| [Async and messaging](references/async-and-messaging.md) | You are tracing queues, workers, cron jobs, fan-out or batch consumers where parent-child does not fit. |
| [Failure modes](references/failure-modes.md) | Traces are broken, missing, duplicated, too expensive or leaking data and you need diagnosis and recovery. |
