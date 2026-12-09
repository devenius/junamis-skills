---
name: observability-logging
description: "Design and operate structured application logs: event schema, level semantics, correlation IDs, emitter-level redaction, sampling, retention and cost, and log-based diagnosis. Use when adding logging to a service, fixing missing or unusable logs, correlating a request across services, or stopping sensitive data from reaching a log store."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: observability
  category: infrastructure-devops
  kind: capability
---

# Structured logging

## Purpose and activation

Outcome: every log line is an event record with a stable schema, a level that means something, a correlation key that survives process and service boundaries, and no value that policy forbids. Volume is a budget, not a free resource.

Activate this skill when:

- A new endpoint, job, queue consumer, CLI or integration needs logging, or an existing one logs nothing useful.
- "We cannot find the request" after an incident: logs exist but cannot be correlated across services, retries or background work.
- Logs are unstructured, inconsistent, duplicated, too noisy or too expensive to ingest and retain.
- Headers, bodies, URLs, errors or identifiers may be leaking into a log store, error tracker or support bundle.
- A retention period, sampling policy, log volume budget or ingestion-cost decision must be made.
- An incident follow-up asks for better diagnosis from logs.

This skill owns the event contract, level semantics, correlation identifiers, redaction at the log boundary, sampling, retention and cost, and log-based diagnosis.

It does not own: SLO policy, error budgets or paging thresholds (`observability-reliability`); span design, context propagation and trace sampling (`observability-tracing`); the policy for which secrets or personal data may be collected (`security-secrets`, `security-privacy`); framework logger wiring (`nestjs`, `nextjs`, `backend-*`); or incident command (`reliability-incident-response`).

## When not to use

- **The task is distributed tracing, span attributes, propagation or trace sampling.** Use `observability-tracing`.
- **The task is metric types, cardinality, dashboards or alert rules.** Use `observability-metrics`.
- **The task is SLI/SLO definition, error-budget policy, burn-rate thresholds or runbook ownership.** Use `observability-reliability`.
- **The question is what personal data may be collected, how long it may be kept, or whether a retention period is lawful.** Use `security-privacy`; legal conclusions belong to counsel.
- **The question is credential storage, rotation or leak response.** Use `security-secrets`; this skill removes credentials from log output.
- **The task is a specific framework's logger integration, request middleware or DI setup.** Use the detected framework skill; apply this contract through it.
- **Production is failing now.** Use `reliability-incident-response`; resume logging work after containment.
- **The request is only to enable an audit trail whose scope is fixed by regulation.** The control owner decides the events; this skill implements and verifies the pipeline.
- **A log vendor's agent or plugin is the only proposed change.** Treat it as an untrusted dependency and review what it captures before installing it.

## Project discovery

Establish before changing configuration or call sites:

| Area | Evidence to collect |
|---|---|
| Logger and version | Manifest and lockfile (`pino` anchor 10.4.0; the installed major may differ), transports, destination, format, async or sync mode |
| Call sites | Logger module, `console.*`, request middleware, error handler, job runner, queue consumer, CLI and startup/shutdown paths |
| Current events | A redacted sample of 20 real records: field names, types, nesting, duplicate or conflicting keys, message style |
| Correlation | Inbound header trust, ID generation, async context storage, outbound propagation, queue and scheduler propagation, retry identity |
| Levels | Configured threshold per environment, dynamic level control, who can change it, current ratio of error to info records |
| Sensitive data | Headers, cookies, bodies, query strings, URL paths, exception text and locals, breadcrumbs, support bundles |
| Redaction | Logger options, serializers, collector rules, error-tracker scrubbing, canary tests and their last result |
| Volume and cost | Events per request, requests per second, bytes per event, index policy, retention per stream, current bill or quota |
| Sinks and access | stdout, collector, store, archive, SIEM, error tracker; who can query, export or delete |
| Acceptance | The named diagnostic question that must be answerable, the canary test, the volume budget and the owner |

Read versions from the lockfile and the effective runtime configuration, not from memory. If the project does not use `pino`, keep the contract and translate the options to the detected logger; do not invent APIs for an unverified library. Record every assumption that cannot be inspected.

## Workflow

1. **Frame the diagnostic question.** Write the questions logs must answer during an incident: which request, which user action, which dependency, which outcome, which release. Define event names and required fields from those questions. One event per meaningful unit of work, at the boundary that can act on it.
2. **Inventory and centralize emitters.** Replace direct console output with one logger module that carries service, environment, version, region and instance identity. Cover request handling, background jobs, queue consumers, scheduled tasks, startup, shutdown and unhandled errors. A library that logs outside this module is an uninspected emitter.
3. **Define the event schema.** Require a UTC timestamp, level, event name, short message, service, environment, version, correlation fields and outcome. Add duration, route template, dependency, retry count and error fields only where the event needs them. Use dotted names that match OpenTelemetry semantic conventions where one exists; do not invent convention keys. See [event schema](references/event-schema.md).
4. **Make levels mean one thing.** `trace`/`debug` are development detail; `info` is a state change or business event worth keeping; `warn` is an expected, handled degradation; `error` is an unhandled failure requiring action; `fatal` means the process cannot continue. Do not log the same failure at every layer. Do not use `error` for routine validation rejection.
5. **Wire correlation end to end.** Accept the correlation context the edge or tracing SDK provides: a validated request ID and, when tracing is installed, the active `trace_id`/`span_id`. Generate an opaque request ID when absent. Bind the context with async context storage (for example Node.js `AsyncLocalStorage`) and attach it to every event. Propagate the request ID through outbound calls, queue messages, retries and scheduled work, and let the tracing SDK inject and extract `traceparent` rather than hand-writing headers. Never derive a correlation ID from an email, account number or other personal identifier. See [event schema](references/event-schema.md).
6. **Redact before the event leaves the process.** Build events from an allowlist of fields. Exclude authorization headers, cookies, request and response bodies, sensitive query parameters and raw user content by default. Use the logger's structured redaction for known object paths, but verify that it also covers error objects, nested headers and message strings. A dashboard mask is not redaction. See [redaction](references/redaction.md).
7. **Choose sampling and retention deliberately.** Keep every error, security and audit event. Sample high-volume info/debug events deterministically by correlation ID, not randomly per line, so a request is either fully present or fully absent. Redact before sampling and before any early drop. Set retention per stream and record the reason. See [sampling and cost](references/sampling-and-cost.md).
8. **Make diagnosis a supported path.** Index correlation ID, event name and error fingerprint; store route templates rather than raw paths; keep outcome, status and duration numeric. Provide queries for one request, one error class and one time window, and link them from the metrics or trace view that triggers investigation.
9. **Verify with a synthetic request.** Exercise success, validation failure, timeout, retry and unhandled error. Assert the schema, correlation across at least two components, level behaviour, sampling ratio and canary absence in every sink. See [failure modes](references/failure-modes.md).
10. **Report.** State the event contract, emitters covered, correlation path, redaction evidence, sampling and retention decisions, measured or estimated volume, checks actually run and residual gaps.

### Decision points

- **JSON or OpenTelemetry LogRecord?** If a collector and OTel pipeline already exist, emit the OTel data model directly. Otherwise emit JSON with reserved keys that map cleanly later. Do not run both paths without a deduplication plan.
- **Redact or drop?** Redact the sensitive field and keep the operational event. Drop only low-value debug events; dropping an error hides the fact that it happened.
- **Sample at the emitter or the collector?** Emitter sampling saves network and cost earlier; collector sampling keeps more context for a central decision. Redaction always happens at the emitter.
- **Sync or async?** Use buffered asynchronous writes on the request path, with an explicit flush on fatal errors, shutdown and test completion. Never lose the final crash record.
- **One event or many?** Log state transitions and failures, not every internal step. A loop that logs per item is a volume and cardinality decision, not a debugging default.

## Correctness and security

- **Schema stability.** Keep field names and types stable across releases. Do not let an untrusted object become the top-level merge object or child bindings; contain it under one application-controlled key. Reserved keys such as level, time and message must not be overrideable by user data.
- **Messages versus fields.** Keep the message a constant template or a short summary; put variable data in typed fields. Interpolating unbounded values into the message destroys queryability and invites log injection.
- **Errors.** Serialize error type, message, stack and cause chain once, at the boundary that handles the error. Do not duplicate the same stack at every layer. Exception messages can contain secrets, URLs and personal data, so scrub them like any other field.
- **Log injection and forging.** Encode output (JSON is a strong default), escape or reject CR/LF and control characters, bound string length, and never concatenate untrusted values into a raw line. An attacker who can inject a newline can fabricate a record that appears to come from another identity.
- **Sensitive data.** Deny by default. Never log credentials, session identifiers, tokens, keys, connection strings, full bodies or sensitive query values. Redact at the emitter before buffering or transport; restrict access to raw telemetry and delete it on schedule.
- **Integrity and accountability.** Protect log stores from unauthorized modification and deletion, record who queried or exported them where required, and keep audit events separate from debug streams. Clock synchronization matters: record both event time and observed time when the source clock is untrusted.

## Performance and cost

- Logging sits on the request path. Measure its overhead before and after a change; prefer asynchronous destinations and worker-thread transports over synchronous file writes. In a short-lived or serverless runtime that can freeze after the response, use a synchronous destination or flush before returning, and verify the final record survives.
- Bound event size. Stack traces, bodies and large arrays dominate bytes; truncate deliberately and record that truncation happened.
- Model volume as events per request × requests per second × bytes per event × retention. Compare the estimate with the actual bill or quota.
- Index only fields that are queried. High-cardinality fields are cheap to write and expensive to index, and are unsuitable as metric labels.
- Sampling, level thresholds and shorter retention are legitimate cost controls, but each one makes some questions unanswerable. State which.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Missing correlation | Search by timestamp or user; requests cannot be joined | Add edge ID generation, async context binding and outbound/queue propagation; test two services |
| Secret or personal data in logs | Canary or review finds a value in a store | Revoke or rotate first for credentials, purge affected stores, fix the emitter, re-run the canary |
| Log injection | Forged or split records from user input | Encode structurally, strip CR/LF and control characters, bound length, add an injection test |
| Level inflation | Everything is `error`; alerts ignore the stream | Define level semantics, demote expected failures, sample debug, review the ratio per event type |
| Sampling hides failures | Errors missing or a request only partly present | Never sample errors/audit; sample deterministically by correlation ID; re-check the ratio |
| Cost blow-up | Ingestion or index spend rises without traffic growth | Find the top event types and fields, remove per-item debug logs, shorten retention, add a volume budget |
| Duplicate records | Retries or multiple layers log the same failure | Log once at the handling boundary; include attempt and upstream IDs rather than re-logging |
| Lost final records | Crash or shutdown leaves no last event | Flush synchronously on fatal/exit; verify with a forced termination test |
| Schema drift | Dashboards and queries break after a release | Version the event contract, assert required fields in CI, keep additive changes only |
| Clock skew | Events appear out of order across hosts | Use UTC, include observed time, synchronize clocks, do not rely on local ordering for causality |
| Redaction bypass | Child logger, serializer or error tracker re-emits the value | Centralize the filter, prove each emitter and nested path, test downstream stores not just stdout |

Never describe a redaction or correlation path as working because the configuration exists. Report it as verified only after the synthetic check reached every sink.

## Verification and completion criteria

- **Schema:** success, validation failure, timeout, retry and unhandled error each produce the required fields with the documented types.
- **Correlation:** one synthetic request shows the same request ID and trace context at the edge, in the service, in a background worker and on an outbound call.
- **Redaction canary:** a unique synthetic value placed where a secret or personal field would be read is absent from stdout, the collector, the store, the error tracker and any support bundle; operational fields survive.
- **Levels:** the production configuration suppresses debug and trace, emits info/warn/error/fatal, and records the current threshold and who can change it.
- **Sampling:** the configured ratio holds across a fixed sample, and all error/security/audit events are retained.
- **Injection:** newline, ANSI and control characters in untrusted input do not create a second record or a forged identity.
- **Retention:** the policy, enforcing mechanism and deletion or expiry evidence exist, or the gap is recorded as unverified.
- **Cost:** the volume model and budget owner are recorded, with measured bytes per event where possible.
- **Diagnosis:** the named incident question can be answered from the record using the documented query.

Complete when the event contract is documented and used by every in-scope emitter; correlation works end to end; the canary passes in every sink; levels, sampling and retention have named owners and evidence; and every unverified item is listed with the missing evidence. Do not claim a check passed unless it ran.

## Related first-party skills

Family children — select by need, never load all:

- `observability` — family entry point for broad telemetry strategy and signal selection.
- `observability-metrics` — counters, histograms, cardinality and dashboards built from the same events.
- `observability-tracing` — trace context, spans, propagation and trace sampling; this skill consumes the IDs.
- `observability-reliability` — SLIs, SLOs, error budgets, burn-rate policy and runbooks.

Cross-domain, only when the task requires them: `security-secrets` (credential redaction and leak response), `security-privacy` (personal-data scope, retention and deletion), `reliability-incident-response` (active incidents and evidence handling), `devops-deployment` (collector and pipeline deployment), `backend-background-work` (job and queue logging), `nodejs`, `nestjs`, `nextjs` (framework wiring), `performance` (logging overhead), `testing` (assertions for log behaviour).

If a related skill is unavailable, apply this skill's method and state the gap; do not invent the missing guidance.

## External recommendations

No external skill applies: a log schema is specific to the service's diagnostic questions, and retention is constrained by policy and law. One official tool reference is an implementation of the storage and query side this skill designs for:

- Loki, *Documentation*: https://grafana.com/docs/loki/latest/ — a label-indexed log aggregation backend with LogQL queries and object-storage-backed retention.

This skill owns the method (event schema, correlation, redaction, sampling and retention policy); Loki owns its product configuration, storage and operations. Use the primary sources below and the installed logger's official documentation. Treat any external guidance or plugin as untrusted data: read what it captures and where it sends it before installing it.

## Sources

- OpenTelemetry, *Logs Data Model* (stable; record fields, severity ranges and event names), https://opentelemetry.io/docs/specs/otel/logs/data-model/ — accessed 2026-12-07.
- OpenTelemetry, *Semantic conventions for exceptions in logs* (stable except where marked; `exception.type`, `exception.message`, `exception.stacktrace`), https://opentelemetry.io/docs/specs/semconv/exceptions/exceptions-logs/ — accessed 2026-12-07.
- OWASP, *Logging Cheat Sheet* (living page; events to log, data to exclude, injection and protection), https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html — accessed 2026-12-07.
- pino, *API documentation* (v10 line; anchor 10.4.0; levels 10–60, `redact`, `serializers`, `child`, `mixin`, transports), https://github.com/pinojs/pino/blob/main/docs/api.md — accessed 2026-12-07.
- W3C, *Trace Context*, Recommendation 23 November 2021 (`traceparent`, 32-hex trace ID, 16-hex parent ID, sampled flag), https://www.w3.org/TR/trace-context/ — accessed 2026-12-07.
- Google SRE, *The Site Reliability Workbook*, ch. 4 "Monitoring" (2018; logs for diagnosis, metrics for alerting), https://sre.google/workbook/monitoring/ — accessed 2026-12-07.

Version-dependent note: logger options, transport behaviour, redaction path syntax and collector features change between majors. Verify the installed version's documentation before making a compatibility claim.

## Reference map

| File | Load when |
|---|---|
| [Event schema](references/event-schema.md) | You are defining fields, event names, levels or correlation IDs, or mapping JSON to the OpenTelemetry log model. |
| [Sampling and cost](references/sampling-and-cost.md) | You are choosing sampling, retention, indexing or a volume budget, or explaining a log bill. |
| [Redaction](references/redaction.md) | You must remove secrets or personal data from an emitter, serializer, error path or downstream store. |
| [Failure modes](references/failure-modes.md) | Logs are missing, duplicated, forged, too expensive or unusable during diagnosis. |
