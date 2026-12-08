# Event schema and correlation

## When to load this reference

Load when defining the fields, names and levels of a structured log event, mapping an existing JSON logger to the OpenTelemetry log model, or wiring request, trace and job correlation. Load it before adding a new event name or a new required field; schema mistakes are expensive to reverse once queries and alerts depend on them.

## The event contract

Treat the log record as a versioned interface between the application and every consumer: the collector, the store, dashboards, alerts, support tooling and incident responders. Write it down in the repository and review changes like an API.

| Element | Rule | Why |
|---|---|---|
| Event name | Stable, dotted, lower-case noun/verb such as `order.create.failed` | Groups records without parsing the message |
| Message | Short constant summary; never the query key | Keeps display separate from machine data |
| Required fields | Always present, even when null is meaningful | Queries do not branch per event |
| Types and units | One type and one unit per field across all events | Prevents `500` versus `"500"` and ms/s ambiguity |
| Cardinality | IDs may be high-cardinality in logs; enum fields must be bounded | Logs tolerate IDs; indexes do not |
| Ownership | Team and runbook or query linked from the schema | An unowned event is never maintained |

## Field reference

Use the OpenTelemetry names where a semantic convention exists. The following are safe anchors; treat custom names as clearly custom rather than inventing convention-like keys.

| Field | Type | Notes |
|---|---|---|
| `time` | number or string | Event time in UTC. Prefer epoch milliseconds for cheap emission, or RFC 3339 when humans read raw files. |
| `level` | number | `pino` numeric level 10–60, or map to `severity_number` 1–24 when emitting OTel. |
| `severity_text` | string | `TRACE`, `DEBUG`, `INFO`, `WARN`, `ERROR`, `FATAL`; keep one spelling per pipeline. |
| `event` | string | Stable event name; maps to OTel `EventName`/`event.name`. |
| `message` or `msg` | string | Short summary. Keep constant templates for repeated events. |
| `service.name` | string | Service identity, not the hostname. |
| `service.version` | string | Release, image tag or commit; the field that makes "since the deploy" queries possible. |
| `deployment.environment.name` | string | `production`, `staging`, `development`, or the organisation's equivalent. Older conventions may use `deployment.environment`; record which one the pipeline expects. |
| `trace_id` | string | 32 lower-case hex characters from W3C Trace Context. |
| `span_id` | string | 16 lower-case hex characters; if present, `trace_id` must be present. |
| `request_id` | string | Opaque ID generated at the edge; survives retries and systems without tracing. |
| `http.route` | string | Low-cardinality route template such as `/orders/:id`; never the raw path. |
| `http.response.status_code` | number | Numeric status, not a string. |
| `duration_ms` or `duration_s` | number | State the unit in the name and use one convention per service. |
| `outcome` | string | Bounded value such as `success`, `failure`, `cancelled`, `timeout`. |
| `error.type` | string | Bounded failure class for grouping; OTel `error.type` is intended to stay low-cardinality. |
| `exception.type` | string | Exception class or fully-qualified name. |
| `exception.message` | string | Scrubbed exception text; can contain sensitive data. |
| `exception.stacktrace` | string | Stack trace in the runtime's natural representation. |

## Level semantics

| Level | `pino` | OTel severity number | Use for |
|---|---|---|---|
| `trace` | 10 | 1–4 | Fine-grained development detail; normally off in production |
| `debug` | 20 | 5–8 | Diagnostic detail needed to reproduce a specific path |
| `info` | 30 | 9–12 | State change, business event, startup/shutdown, accepted work |
| `warn` | 40 | 13–16 | Expected, handled degradation: retry, fallback, validation rejection with a bounded cause |
| `error` | 50 | 17–20 | Unhandled failure that needs a human or an automated response |
| `fatal` | 60 | 21–24 | The process cannot continue; flush before exit |

Rules that prevent level inflation:

- A validation rejection caused by a client is `info` or `warn`, not `error`, unless it indicates abuse or a defect.
- Log a failure once, at the layer that handles it. A repository, service and controller that each log the same exception produce three incidents in the store.
- `fatal` means imminent exit. In `pino`, `fatal` flushes synchronously, so using it for ordinary errors costs latency.
- The threshold is configuration, not code. Record the effective production level and who may change it.

## Correlation design

There are two related but different identifiers:

- **`trace_id` / `span_id`** come from W3C Trace Context and link logs to the distributed trace. The `traceparent` value is `version-trace_id-parent_id-flags`, for example `00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01`. Trace IDs are 16 bytes (32 hex characters), parent IDs 8 bytes (16 hex characters), and all-zero values are invalid.
- **`request_id`** is an application-level interaction identifier. It survives even when tracing is disabled or sampled out, and it should be propagated to queues and batch jobs.

Generate both with a cryptographic RNG, not a counter or `Math.random`. Never derive them from a user identifier. If tracing is installed, use the configured propagator to validate and extract `traceparent` and to start a new trace when it is absent or malformed; do not hand-parse or hand-write W3C headers. With request IDs only, trust a proxy value from that proxy and bound its length and character set.

```js
import { AsyncLocalStorage } from 'node:async_hooks';

const context = new AsyncLocalStorage();

export function withRequestContext(fields, fn) {
  return context.run(fields, fn);
}

export function requestLogger(baseLogger) {
  const f = context.getStore() ?? {};
  return baseLogger.child({ request_id: f.requestId, trace_id: f.traceId, span_id: f.spanId });
}
```

Bind the context at the edge, then read it in the logger factory rather than threading IDs through every signature. Propagate it to outbound calls, queue attributes and scheduled work; a worker that starts a new trace should still carry the originating `request_id` when the work belongs to the same interaction. Retries keep the logical request ID and add an attempt count; each retry may create a new span, but it must not look like a new user request.

## Emission examples

```js
import pino from 'pino';

const logger = pino({
  level: process.env.LOG_LEVEL ?? 'info',
  base: { service: 'orders-api', env: process.env.NODE_ENV, version: process.env.SERVICE_VERSION },
  redact: {
    paths: ['req.headers.authorization', 'req.headers.cookie', 'password', '*.token'],
    censor: '[REDACTED]',
  },
});

logger.info(
  {
    event: 'http.request.completed',
    request_id: req.id,
    trace_id: trace.traceId,
    span_id: trace.spanId,
    'http.request.method': req.method,
    'http.route': req.route?.path,
    'http.response.status_code': res.statusCode,
    duration_ms: elapsed,
    outcome: res.statusCode >= 500 ? 'failure' : 'success',
  },
  'request completed',
);
```

`pino` redaction applies to the object paths it is given; it does not rewrite arbitrary text inside the message or values already serialized into a string. Verify nested headers, error objects and child loggers explicitly. See [redaction](redaction.md).

## Schema evolution

- Add fields; do not rename or retype existing ones. A rename is a new field plus a migration window and a query update.
- Keep optional fields genuinely optional; making one required breaks every emitter that has not been updated.
- Assert required fields in a test that runs on every change, and record which fields are indexed.
- When mapping to OpenTelemetry, preserve `Timestamp`, `ObservedTimestamp`, `TraceId`, `SpanId`, `SeverityText`, `SeverityNumber`, `Body`, `Resource`, `Attributes` and `EventName` semantics rather than inventing a parallel model.

## Sources

- OpenTelemetry, *Logs Data Model* (stable; record fields and severity ranges), https://opentelemetry.io/docs/specs/otel/logs/data-model/ — accessed 2026-12-07.
- OpenTelemetry, *Semantic conventions for exceptions in logs* (stable except where marked), https://opentelemetry.io/docs/specs/semconv/exceptions/exceptions-logs/ — accessed 2026-12-07.
- W3C, *Trace Context*, Recommendation 23 November 2021, https://www.w3.org/TR/trace-context/ — accessed 2026-12-07.
- pino, *API documentation* (levels, `child`, `mixin`, `redact`, `serializers`), https://github.com/pinojs/pino/blob/main/docs/api.md — accessed 2026-12-07.
- OWASP, *Logging Cheat Sheet* (event attributes, interaction identifier, data to exclude), https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html — accessed 2026-12-07.
