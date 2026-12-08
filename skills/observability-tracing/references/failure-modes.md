# Failure modes

## When to load this reference

Load this when traces are missing, split, duplicated, too expensive, delayed or leaking data, and you need a diagnosis path. Start with the symptom, then work from the application boundary outward to the collector and backend.

## 1. Triage sequence

1. **Find one trace.** Take a known request and search by trace ID or by a unique low-cardinality attribute. If it does not exist, the problem is before query.
2. **Check the first hop.** Is there a server span at the edge? Does its `traceparent` reach the next service?
3. **Check the last hop.** Is the database or queue client span present? Missing client spans point to instrumentation or sampling, not the backend.
4. **Check the span count.** A trace with one span per service but no children suggests auto-instrumentation did not load. A trace with duplicate server spans suggests double instrumentation.
5. **Check sampling.** Compare the configured sampler, the `sampled` flag and the backend's ingest. A sampled-out trace is absent by design.
6. **Check export.** Look for queue-full, export-failure, refused-span and collector-drop signals before blaming the query.

Record the trace ID and the step that failed. "Tracing is broken" is not a diagnosis.

## 2. Propagation failures

| Failure | Symptom | Diagnosis | Recovery |
|---|---|---|---|
| No extraction | Every service has a different trace ID | Inspect inbound headers and middleware order | Add or fix the server propagator; restart the trace only on invalid input |
| No injection | Downstream span is a new root | Inspect outbound request/message headers | Inject with the SDK propagator on every client |
| Gateway strips headers | Trace stops at the edge | Capture headers before and after the proxy | Allow `traceparent` and `tracestate`; document the change |
| CORS blocks browser headers | Browser trace never reaches the API | Check preflight and `Access-Control-Allow-Headers` | Allow the headers for trusted origins only |
| Queue drops headers | Producer trace ends at publish | Inspect a real message's metadata | Move the carrier into a preserved field; test with a real broker |
| Incorrect manual join | Two traces merged or a parent forced | Inspect span context and parent IDs | Use extraction and links per convention; never hand-build IDs |

## 3. Missing or duplicated spans

| Failure | Symptom | Diagnosis | Recovery |
|---|---|---|---|
| SDK starts late | Only manually created spans appear | Check bootstrap order against module load | Load telemetry with `--import` or the framework's earliest hook |
| Wrong ESM mode | Instrumentation silently does nothing | Check runtime module type and loader hook | Add the supported loader or switch the instrumentation entry |
| Instrumentation disabled | Specific library has no spans | Inspect instrumentation config and package presence | Enable the instrumentation; pin a compatible version |
| Double instrumentation | Two server spans for one request | List active instrumentations and manual wrappers | Remove one wrapper; do not patch the same library twice |
| Span too short | Child spans appear without parent | Check context across async boundaries | Propagate context into promises, threads and callbacks |
| Sampling hides the trace | No trace for a failing request | Compare sampler and `sampled` flag | Raise the rate or keep errors at the tail |
| Backend retention | Old trace cannot be found | Check retention versus trace age | Query within retention; extend only with cost approval |

## 4. Sampling and export failures

| Failure | Symptom | Diagnosis | Recovery |
|---|---|---|---|
| Ratio misunderstood | Far fewer traces than expected | Check whether the ratio applies at the root and whether a second stage samples | Record both stages; adjust the effective rate |
| Tail sampler splits a trace | Different spans sampled differently | Check collector routing by trace ID | Route all spans to one instance; use a trace-aware balancer |
| Tail buffer too small | Errors missing during bursts | Watch `sampling_trace_dropped_too_early` and removal age | Increase `num_traces` or reduce `decision_wait`; add memory |
| Batch queue full | Spans missing around incidents | Check queue size and drop counters | Increase queue within memory or sample down; do not ignore |
| Export timeout | Spans delayed or dropped | Compare timeout, backend latency and shutdown grace | Raise timeout carefully or reduce batch size; keep shutdown longer |
| Shutdown loses data | Gap on every deploy | Check for a flush call before exit | Call `shutdown()` and extend termination grace |
| Direct export fails | Application errors or latency during backend outage | Check exporter error handling | Route through a collector with a bounded queue |

## 5. Cardinality and security failures

| Failure | Symptom | Diagnosis | Recovery |
|---|---|---|---|
| Identifier in attributes | Index or bill grows with users | List distinct values per attribute | Remove or hash identifiers; allowlist attributes |
| Raw URL or SQL | Sensitive values visible in trace UI | Inspect span and event values | Redact query values and literals; capture templates only |
| Body or header capture | Tokens or personal data stored | Search for body/header attributes | Disable capture, redact, rotate exposed secrets |
| Shared tenant index | One customer can query another | Review backend access and tenant filters | Isolate or enforce authorization; treat as a breach |
| Cleartext export | Credentials and traces on the wire | Inspect endpoint scheme and collector config | Enable TLS and mTLS where required |
| Header secret in config | Token in source or a readable file | Search repository and collector config | Move to a secret manager; rotate |

## 6. SDK and version failures

| Failure | Symptom | Diagnosis | Recovery |
|---|---|---|---|
| Mixed API/SDK versions | Duplicate or no spans; type errors | Compare `@opentelemetry/api`, SDK and instrumentation versions | Align to a tested set; read the compatibility notes |
| Old semantic conventions | Queries return nothing | Dump one span's attributes | Update queries or opt into the current conventions |
| New API, old example | Constructor or option not found | Read the installed package README | Use the matching `NodeSDK` or `startNodeSdk` shape |
| Resource identity missing | All services collapse to `unknown_service` | Inspect resource attributes | Set `service.name`, version and instance deliberately |
| Exporter package mismatch | 404 or protocol error | Check gRPC versus HTTP exporter and endpoint path | Use the matching exporter and path |

## 7. Cost and volume failures

| Failure | Symptom | Diagnosis | Recovery |
|---|---|---|---|
| Sampling label wrong | Reported rate differs from actual | Multiply head and tail retention | Document effective rate; fix dashboards |
| Excessive child spans | Hundreds per trace | Inspect span count per trace | Instrument boundaries, not loops |
| Duplicate export | Two backends receive the same spans | List exporters and pipelines | Keep one primary path |

## 8. Reporting a blocked or partial result

When you cannot complete the work, report:

- the trace ID or configuration that could not be verified;
- why: missing backend access, missing collector telemetry, incompatible versions or an unowned pipeline;
- what you did observe, with the query and time window;
- the risk while the gap remains, especially if errors or personal data may be missing;
- the decision or access needed, and from whom.

Never claim a trace pipeline works because spans appeared once. State the healthy, error, async, sampled-out, outage and shutdown cases you actually exercised, and mark the rest `unverified`. Recovery order after an incident: propagation and export, then error retention, then redaction and cardinality, then collector sizing, then a regression check.

## Sources

- OpenTelemetry documentation, *Context propagation* (accessed 2026-12-07): https://opentelemetry.io/docs/concepts/context-propagation/
- OpenTelemetry documentation, *Sampling* (accessed 2026-12-07): https://opentelemetry.io/docs/concepts/sampling/
- OpenTelemetry specification, *OTLP exporter configuration* (stable; checked 2026-12-07): https://opentelemetry.io/docs/specs/otel/protocol/exporter/
- OpenTelemetry Collector Contrib, *Tail sampling processor* — warnings, metrics and scaling (beta; checked 2026-12-07): https://github.com/open-telemetry/opentelemetry-collector-contrib/tree/main/processor/tailsamplingprocessor
- OpenTelemetry semantic conventions, *HTTP spans* (stable; checked 2026-12-07): https://opentelemetry.io/docs/specs/semconv/http/http-spans/
- OpenTelemetry JS, *SDK for Node.js README* (checked 2026-12-07; API transition and environment variables): https://github.com/open-telemetry/opentelemetry-js/tree/main/experimental/packages/opentelemetry-sdk-node
