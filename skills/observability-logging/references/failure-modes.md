# Logging failure modes and recovery

## When to load this reference

Load when logs are missing, duplicated, malformed, forged, too expensive or unusable during an incident; when a redaction or correlation change failed; or when you must report that a logging check could not be completed. Use it to diagnose in order rather than changing configuration at random.

## Triage order

Work from the emitter outward. Each step has a cheap check; do not skip to retention or the vendor.

1. **Is logging enabled?** Effective level, `enabled` flag, transport status, destination writability and process startup path.
2. **Is the event emitted?** A synthetic event at the call site; check the call is reachable and not inside a swallowed exception.
3. **Is it filtered?** Level comparison, custom levels, per-transport level, sampler, collector drop rule, relabel or filter.
4. **Did it leave the process?** Destination buffer, flush, backpressure, worker-thread transport failure, stdout capture by the platform.
5. **Did the store accept it?** Collector health, authentication, quota, index rejection, schema mapping, timestamp range.
6. **Can it be queried?** Field mapping, analyzed versus keyword field, time zone, index pattern, retention window, permission.
7. **Is the content correct?** Correlation IDs, clock skew, duplicate records, schema drift, redaction overreach.

## Symptom to first check

| Symptom | First check | Usually means |
|---|---|---|
| No records at all from one service | Effective level and transport startup | Level set to `silent`, missing destination, or startup failed before the logger initialised |
| Records from some requests only | Sampling rule and correlation hash | Deterministic sample excludes part of the traffic, or a code path bypasses the logger |
| Message present, fields missing | Logger merge order and serializer | The object was dropped, nested under another key, or overwritten by a reserved key |
| Fields present, message empty | Message key conflict | The merge object contains `msg`, or the call passes only an object |
| Duplicate records | Middleware, retry and layer logging | The same failure is logged at several layers, or a retry re-emits the whole request event |
| Records out of order | Event time versus observed time | Source clock skew or buffered delivery; do not infer causality from store order |
| A known error has no record | Error swallowed or logged below threshold | A `catch` returns without logging, or the error is logged at `debug` |
| Sensitive value in the store | Every emitter and nested path | Denylist gap, serializer leak, child logger override, or viewer-only masking |
| Search by request ID finds nothing | ID field name and index | The field is not indexed, the ID was regenerated, or only some services receive it |
| Volume or bill jumped | Top event types and fields | Loop logging, debug left on, retry storm, new tenant, stack duplication |
| Retention deleted evidence | Lifecycle rule and clock | The event time is older than the window, or ingestion time triggered expiry early |

## Failure catalogue

| Failure | Symptom | Recovery | Prevention |
|---|---|---|---|
| Unstructured interpolation | Useful text, unqueryable store | Add the event name and typed fields; keep a migration window | Schema review and lint for message concatenation |
| Log injection | Forged or split records, ANSI control sequences | Encode structurally, strip CR/LF and control characters, bound length | Treat all input as untrusted; test with newline and escape payloads |
| Level inflation | Everything is `error`; alerts are ignored | Define level semantics, demote expected failures, review ratios per event | Level guidance in the event contract |
| Debug in production | Volume and cost jump; sensitive detail appears | Restore the configured level, then find why it changed | Config-as-code and a volume alert |
| Missing correlation | Requests cannot be joined across services | Add edge generation, async context and propagation; backfill is impossible | Correlation test in CI with two components |
| Correlation forgery | An inbound ID collides or misleads | Validate shape and trust boundary; regenerate when untrusted | Accept IDs only from the configured proxy or trace context |
| Secret or PII leak | Canary or review finds a value | Revoke credentials first, purge stores, fix the emitter, re-test | Allowlist and per-sink canary |
| Redaction bypass | Child logger or serializer re-emits a field | Remove the override, centralize child construction, test nested paths | Per-emitter tests, code review of serializer changes |
| Sampling hides errors | Error counts fall while harm continues | Retain all errors and audit events; mark historical counts incomplete | Sampling policy by event class |
| Sampling breaks a request | Half the records for one interaction | Sample deterministically by request/trace ID | Propagate the sampling decision |
| Duplicate logging | Several copies of one failure | Log once at the handling boundary, include attempt metadata | Code review and a duplicate-rate query |
| Schema drift | Dashboards and saved queries break | Additive fields only; map old and new during migration | Required-field assertions in CI |
| Clock skew | Events appear out of order or outside the window | Synchronize clocks, record observed time, widen query bounds | Time-sync monitoring |
| Retention overrun | Old personal or sensitive data remains | Delete or anonymise, fix the lifecycle rule, record the exception | Retention owner and expiry check |
| Lost final record | Crash or shutdown has no last event | Flush on fatal and shutdown; test forced termination | Flush path in the logger module |

## Worked diagnosis: one request is missing

1. Capture the request ID, timestamp with time zone, route and release. Do not guess from the message text.
2. Send the same synthetic request in a non-production environment with the same release and configuration. If the event is absent there, the defect is in the emitter; if present, compare configuration, sampling and sink.
3. At the edge, assert the ID is generated and logged. At the service, assert the child logger carries it. At the worker or outbound call, assert propagation.
4. Query the store by the exact ID field, not full text, and widen the time range by the maximum clock skew.
5. Inspect the collector or pipeline drop counters and the store's rejection or quota metrics. A green application log and a red collector are a common split.
6. If the request was sampled out, say so. If the field is not indexed, say so. Do not "fix" it by lowering the level globally.

## Safe recovery rules

- Do not enable `debug` or body capture across a production fleet without a bounded window, an owner and a rollback. Prefer one canary instance or a targeted request header.
- Do not delete logs, rotate them away or rewrite retention during an incident unless the data is itself the hazard. Preserve evidence first; coordinate with `reliability-incident-response`.
- Do not log a secret, token or personal value "just to confirm" redaction. Use a synthetic canary.
- Do not claim a correlation or redaction path works from configuration review alone.

## Reporting blocked work

Say:

- what was inspected;
- which check could not run and why (missing environment, no access, no collector, no store query);
- missing evidence and remaining risk;
- the exact decision or access needed from the owner;
- whether the work is complete, partially verified or blocked.

Example: "Emitted a synthetic event and confirmed it at stdout; the collector endpoint is not reachable from this environment, so downstream redaction is unverified. No store credentials were provided, so the canary was not checked there."

## Verification and completion criteria

- The triage order was followed and the failing layer is named.
- A synthetic event reproduces the symptom before the fix and disappears after it.
- Correlation, redaction, level and sampling checks ran in the changed environment.
- Recovery did not widen data collection or retention beyond the approved scope.
- Every unverified layer is listed with the missing evidence and owner.
- The failure has a prevention: a test, alert, schema rule or configuration guard.

## Sources

- OWASP, *Logging Cheat Sheet* (injection, data exclusion, verification, failure effects), https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html — accessed 2026-12-07.
- pino, *API documentation* (levels, transports, flush and child logger behaviour), https://github.com/pinojs/pino/blob/main/docs/api.md — accessed 2026-12-07.
- OpenTelemetry, *Logs Data Model* (timestamp, observed timestamp, severity and trace fields), https://opentelemetry.io/docs/specs/otel/logs/data-model/ — accessed 2026-12-07.
- Google SRE, *The Site Reliability Workbook*, ch. 4 "Monitoring" (logs for diagnosis, metrics for alerting), https://sre.google/workbook/monitoring/ — accessed 2026-12-07.
