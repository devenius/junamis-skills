# Context and spans

## When to load this reference

Load this when a trace breaks at a boundary, when you are adding spans or attributes, or when existing instrumentation uses old semantic-convention keys. It covers W3C context, span anatomy, HTTP conventions and the Node.js bootstrap shape. Sampling and export are in [sampling-and-export.md](sampling-and-export.md).

## 1. Propagation is the contract

W3C Trace Context defines two headers:

```
traceparent: 00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01
tracestate: vendor=opaque
```

| `traceparent` field | Width | Rule |
|---|---|---|
| version | 2 hex | `00`; `ff` is forbidden |
| trace-id | 32 hex | 16 bytes, globally unique, all-zero invalid |
| parent-id | 16 hex | 8 bytes, the caller's span ID, all-zero invalid |
| trace-flags | 2 hex | Least-significant bit is `sampled` |

`tracestate` is a comma-separated list of up to 32 key/value entries. Propagate at least 512 characters and truncate whole entries, removing entries longer than 128 characters first. Do not put personal data or secrets in either.

Processing rules:

- **No `traceparent`:** start a new trace and discard an orphan `tracestate`.
- **Valid `traceparent`:** continue the trace; update `parent-id` for the new span.
- **Invalid header:** restart the trace.
- **Higher version:** parse the known `00` prefix if the length permits; otherwise restart.
- **Proxies:** forward the headers unchanged; a proxy that drops them silently breaks every trace behind it.

## 2. Where to inject and extract

| Boundary | Inject into | Extract from | Common failure |
|---|---|---|---|
| HTTP client/server | Request headers | Incoming headers | Gateway strips unknown headers |
| Queue publish/consume | Message headers or properties | Received message | Producer injects, consumer never extracts |
| Cron or scheduled job | Job payload or trigger metadata | Job context | Scheduler starts a new root every run |
| WebSocket / SSE | Handshake or first message | Connection context | Context lost after upgrade |
| Browser to API | `traceparent` on fetch | Server middleware | CORS does not allow the headers |
| Batch fan-out | One creation context per message | Per-message context | One parent for many messages |

Use the SDK propagator. In Node.js the default is generally `tracecontext` plus `baggage`; confirm `OTEL_PROPAGATORS` in the deployed environment. Baggage propagates across services and is visible to them, so keep it small and non-sensitive.

## 3. Span anatomy

| Part | Rule | Example |
|---|---|---|
| Name | Low cardinality, operation-oriented | `GET /checkout/{id}` |
| Kind | `SERVER`, `CLIENT`, `PRODUCER`, `CONSUMER`, `INTERNAL` | Inbound HTTP is `SERVER` |
| Status | `UNSET` normally; `ERROR` on failure | Failed charge is `ERROR` |
| Attributes | Namespaced, bounded, redacted | `http.response.status_code=500` |
| Events | Discrete moments on the span | `exception` with type, message, stack |
| Links | Causal relationships that are not parentage | Batch consumer to 20 creation contexts |
| Resource | Identity of the emitting process | `service.name`, `service.version` |

Span kind is not decoration: tools use it to build service maps and latency breakdowns.

### Naming

- HTTP server: `{method} {route}` using the matched route, not the raw path.
- HTTP client: `{method}` or `{method} {low-cardinality target}`.
- Messaging: `{operation} {destination}` such as `publish orders` or `process orders`.
- Internal: a verb and object such as `authorize payment` or `render invoice`.
- Never put a user ID, order ID, email, raw URL or SQL statement in the name.

## 4. Status and errors

- Leave status `UNSET` for success. `OK` is an explicit assertion that the operation succeeded, not the default.
- Set `ERROR` when the operation failed, and add `error.type` with a predictable low-cardinality value.
- Record an exception event with `exception.type`, `exception.message` and `exception.stacktrace` where the runtime provides them.
- HTTP 4xx is not automatically an error: a server-side 404 may be a normal lookup. Follow the HTTP conventions for the span kind.
- An intentional cancellation is not an error; do not mark it `ERROR` or set `error.type`.

## 5. Attributes and cardinality

Use current semantic conventions rather than inventing keys. Common HTTP migrations:

| Older key | Current key |
|---|---|
| `http.method` | `http.request.method` |
| `http.status_code` | `http.response.status_code` |
| `http.url` | `url.full` |
| `http.target` | `url.path` and `url.query` |
| `http.host` | `server.address` and `server.port` |
| `http.user_agent` | `user_agent.original` |
| `net.peer.ip` | `network.peer.address` |
| `http.route` | `http.route` (unchanged) |

Do not assume every service emits the new keys. Instrumentation may keep old conventions by default, and `OTEL_SEMCONV_STABILITY_OPT_IN` controls dual emission during migration. Check the installed instrumentation version and the emitted span before writing a query.

Cardinality rules:

- Allowlist business attributes. An arbitrary object or error message becomes an unbounded dimension.
- Hash or bucket high-cardinality identifiers when correlation matters; do not record the raw value.
- Never record request/response bodies, cookies, authorization headers, tokens or full query strings.
- Apply SDK limits: `OTEL_SPAN_ATTRIBUTE_COUNT_LIMIT`, `OTEL_ATTRIBUTE_VALUE_LENGTH_LIMIT`, `OTEL_SPAN_EVENT_COUNT_LIMIT`, `OTEL_SPAN_LINK_COUNT_LIMIT`.
- Redact again in the collector. Defence in depth catches the service that forgot.

## 6. Links instead of fake parents

A span has one parent. Use links when:

- a batch consumer processes many messages, each with its own creation context;
- a fan-out worker handles work derived from several upstream traces;
- an operation is triggered by a schedule and also by a user request;
- a retry or reconciliation must reference the original attempt without pretending to be its child.

Links preserve causality without inventing a hierarchy. Record the attributes needed to identify the related message or trace.

## 7. Node.js bootstrap shape

The installed `@opentelemetry/sdk-node` may expose the long-standing `NodeSDK` class, the newer `startNodeSdk()` function, or both. Read the package README and version before copying an example.

```js
// telemetry.mjs — verify exports and constructor shapes against installed versions.
import { NodeSDK } from '@opentelemetry/sdk-node';
import {
  BatchSpanProcessor,
  ParentBasedSampler,
  TraceIdRatioBasedSampler,
} from '@opentelemetry/sdk-trace';
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-http';

const sdk = new NodeSDK({
  serviceName: 'checkout',
  sampler: new ParentBasedSampler({ root: new TraceIdRatioBasedSampler(0.1) }),
  spanProcessors: [
    new BatchSpanProcessor({ exporter: new OTLPTraceExporter() }),
  ],
});

sdk.start();

process.once('SIGTERM', async () => {
  await sdk.shutdown();
  process.exit(0);
});
```

Then start the process with the bootstrap before application code, for example `node --import ./telemetry.mjs app.js`. The newer `startNodeSdk()` API replaces `serviceName` with `resourceAttributes` and drops the `traceExporter` convenience option, so do not mix examples from different APIs.

Set `service.name`, `service.version` and `service.instance.id` deliberately; without them every process collapses into one anonymous service. Add `deployment.environment.name` where supported.

## 8. Checklist

- [ ] SDK starts before instrumented modules load.
- [ ] Inbound extraction and outbound injection exist at every boundary.
- [ ] `traceparent` survives gateways, proxies and CORS where applicable.
- [ ] Span names and attributes follow the installed semantic conventions.
- [ ] Status and exception events distinguish failure from success.
- [ ] No body, credential, token or unbounded identifier is recorded.
- [ ] Batch and fan-out use links, not fabricated parents.
- [ ] The bootstrap flushes on shutdown.
- [ ] Old and new convention keys were checked on a real span.

## Sources

- W3C, *Trace Context*, W3C Recommendation 23 November 2021 (accessed 2026-12-07): https://www.w3.org/TR/trace-context/
- OpenTelemetry documentation, *Context propagation* (accessed 2026-12-07): https://opentelemetry.io/docs/concepts/context-propagation/
- OpenTelemetry documentation, *Traces* (accessed 2026-12-07): https://opentelemetry.io/docs/concepts/signals/traces/
- OpenTelemetry semantic conventions, *HTTP spans* (stable; checked 2026-12-07): https://opentelemetry.io/docs/specs/semconv/http/http-spans/
- OpenTelemetry documentation, *JavaScript — Getting started with Node.js* (checked 2026-12-07): https://opentelemetry.io/docs/languages/js/getting-started/nodejs/
- OpenTelemetry JS, *SDK for Node.js README* (checked 2026-12-07; documents the `NodeSDK` to `startNodeSdk` transition): https://github.com/open-telemetry/opentelemetry-js/tree/main/experimental/packages/opentelemetry-sdk-node
