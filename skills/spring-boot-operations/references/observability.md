# Observability

## When to load this reference

Load when adding metrics, traces or structured logs to a Spring Boot service, controlling tag cardinality, or propagating context across async and messaging boundaries.

## Metrics with Micrometer

- Micrometer is the facade; the registry (`micrometer-registry-prometheus`, OTLP, Datadog, etc.) is the exporter. Add exactly the registry the platform scrapes.
- Prefer the **Observation API** (`ObservationRegistry`, `@Observed`, `Observation.createNotStarted`) so one instrumentation produces metrics and traces with consistent names and tags.
- Common tags: `management.metrics.tags.*` for environment, region or service, never for request-specific values.
- Core meter types: `Counter` (monotonic count), `Gauge` (current value, usually a queue depth or pool size), `Timer` (latency distribution), `DistributionSummary` (sizes), `LongTaskTimer` (in-flight work).
- `@Timed` / `@Counted` on a bean method is convenient, but a method name with an argument in the metric tag multiplies series. Use explicit, bounded tags.
- Percentiles and histogram buckets are a cost decision: enable them only for the meters you actually query.

### Cardinality control

- Never tag with user id, order id, raw path, email, tenant-unbounded value or exception message.
- Normalize a path to a template (`/orders/{id}`), not the concrete URL.
- For an error dimension, use a small enum (status class, error code), not the message.
- Cardinality is a production risk: a new tag multiplies every series and can exhaust the registry or the backend.

## Tracing with Micrometer Tracing

- Add a bridge (`micrometer-tracing-bridge-brave` or `micrometer-tracing-bridge-otel`) and an exporter (Zipkin, OTLP). Choose one, not several.
- Set a sampling probability (`management.tracing.sampling.probability`); 1.0 in production is expensive. Tail sampling belongs in the collector, not the app.
- Propagation defaults to W3C `traceparent`/`tracestate`; keep it when interoperating with other services and gateways.
- Observation spans cover HTTP server/client, template rendering and repository calls when the corresponding instrumentation is present.
- Async and messaging boundaries do not inherit the thread-local context automatically. Propagate explicitly across `@Async`, executors, `CompletableFuture`, Kafka/AMQP headers and scheduled jobs, and assert the child span shares the trace id.

## Logging

- Log to stdout in containers; the platform ships the stream.
- Configure levels per package (`logging.level.com.example.orders=DEBUG`), not globally at DEBUG. The `loggers` actuator endpoint can change them at runtime when authorized.
- Include the trace id and span id in the pattern or MDC so a log line joins a trace. Do not invent a correlation id when the tracing context already supplies one.
- Structured logging (JSON, ECS, GELF, Logstash) is a deployment choice: confirm the supported format property in the installed version before quoting it. A structured format is what makes fields queryable; a pretty pattern is for humans.
- Redact secrets, tokens, authorization headers, cookies, full card numbers and personal data at the emitter. A logger that prints an entity can leak.
- Log at boundaries (inbound request summary, outbound call result, state transition) with outcome and duration, not every line.

## Putting it together

| Signal | Use for | Cost control |
|---|---|---|
| Metrics | Rates, saturation, latency percentiles, alerts | Bounded tags, histograms only where queried |
| Traces | Where one slow or failed request spent time | Fractional sampling, collector-side policy |
| Logs | Discrete events, errors with context, audit | Levels per package, structured fields, redaction |

Alert on symptoms (error rate, latency, saturation), not on every cause. A metric nobody queries and a trace nobody samples are pure cost.

## Verification

- One request produces the expected meter with the expected tag set (assert names and cardinality).
- One request produces a trace with a propagated trace id across any async boundary.
- A log line contains the trace id and no secret.
