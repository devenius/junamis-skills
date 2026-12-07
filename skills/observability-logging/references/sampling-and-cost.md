# Sampling, retention and log cost

## When to load this reference

Load when log volume, ingestion spend or retention is a concern, when deciding whether to sample an event stream, or when a cost or retention change could remove evidence needed for diagnosis, security or audit. Sampling a log stream is an evidence decision before it is a cost decision.

## What may be sampled

| Event class | Default | Notes |
|---|---|---|
| Fatal/error with an unhandled failure | Keep 100% | The event is the incident record; sampling hides failures and corrupts error rates |
| Security and audit events | Keep 100% | Authentication, authorization, admin action, data export, key use; retention may be fixed by policy or law |
| State changes and business events | Keep 100% | Order created, payment captured, job completed; these are facts, not diagnostics |
| Access/request completion at info | Keep, or sample by request | Often the highest-volume stream; deterministic request sampling preserves whole requests |
| Debug/trace detail | Sample aggressively | Useful only on a known failing path; prefer a temporary level raise |
| Health checks and readiness probes | Drop or separate | High volume, low diagnostic value; keep a separate low-retention stream if needed |
| Duplicate records from retries or several layers | Deduplicate | Do not sample as a substitute for fixing duplicate emission |
| Raw body/header capture | Do not emit by default | Redact or omit; a debug flag needs a time limit and an owner |

Never sample the *only* record of a security event, an audit action, a financial transaction or a failure that triggers an alert. If a query counts errors from logs, sampling changes the count; state that the count is an estimate.

## Sampling strategies

| Strategy | How it works | Good for | Risk |
|---|---|---|---|
| Level threshold | Emit only at or above a configured level | Debug/trace suppression | A too-high threshold removes the context needed to reproduce a bug |
| Deterministic per-request | Hash `trace_id` or `request_id`, keep when `hash % N == 0` | Keeping a request's records together | Low-traffic request types may disappear entirely |
| Per-event-type rate limit | Allow N events per type per interval | Noisy retry or polling events | First occurrence of a new failure may be dropped |
| Tail sampling at the collector | Buffer a trace and decide by error, latency or attribute | Keeping interesting traces while dropping the rest | Requires a collector with buffering and enough memory; logs are not traces |

For request-scoped sampling, decide once at the edge and propagate the decision to every service. Hashing the trace ID independently in each service gives a consistent decision without shared state. For log records that are not part of a trace, hash a stable request or job ID; never use `Math.random()` per line.

Redact before sampling, not after. A sampler that inspects a field to decide may copy that field into its own logs, and a dropped record cannot be redacted later.

## Volume and cost model

Estimate before changing retention or sampling:

```text
events/day   = requests/second × 86,400 × events/request
bytes/day    = events/day × average bytes/event
ingest/day   = bytes/day × (1 + index overhead factor)
monthly cost = ingest/day × retention days × price per GB
```

Use measured bytes per event and the provider's actual price; do not substitute a remembered number. Separate ingestion, index, storage, query/scan and egress, because the cheapest lever differs by provider.

| Scenario | Events/request | Main lever |
|---|---|---|
| Request-completion logging at 100% | 1–3 | Deterministic request sampling, shorter info retention |
| Per-item loop logging | 10–1000 | Remove the loop log, aggregate one summary event |
| Full body/header capture | Large | Omit by default; time-boxed debug flag |
| Error with stack trace | Large but rare | Keep; truncate repeated frames, not the error |
| Debug left on in production | Very large | Fix the level configuration, then review why it drifted |
| Duplicate logging at several layers | 2–5× | Log once at the handling boundary |

Common levers, in order of preference: remove events nobody queries; reduce fields and stack duplication; fix duplicate emitters; raise the level for noisy libraries; sample request-scoped info events; shorten retention for debug/info; move cold data to cheaper storage; then negotiate ingestion price. Sampling before removing waste hides the waste.

## Retention

Retention is set per stream, not per organisation. Define the clock trigger (event time or ingestion time), the maximum, any minimum required by audit or legal hold, and the mechanism that enforces it.

| Stream (example only) | Example retention | Rationale |
|---|---|---|
| Application debug | 3–7 days | Reproduction window; high volume, low long-term value |
| Application info/access | 14–30 days | Incident and trend analysis |
| Application errors | 30–90 days | Recurring-failure detection and postmortem evidence |
| Security/audit | Policy-defined, often longer | Investigation, access review and legal duty |

These are examples to discuss with the owner, not defaults. Legal, contractual and regulatory requirements decide the audit minimum; `security-privacy` owns the personal-data schedule. Logs and backups are separate copies: expiry in the store does not expire a backup, an export or a SIEM copy.

Index only fields that are queried. Full-text indexing every field is the most common hidden cost. Keep raw records in cheaper object storage and index the correlation ID, event name, level, service, error class and time.

## Measurement

- Measure bytes per event from real records, including the newline and transport envelope.
- Count events per request and per event type; the top ten types usually explain most volume.
- Record the retention setting and the enforcing job or lifecycle rule for every stream.
- Reconcile the model with the actual bill or quota; a model that is not checked against a bill is a guess.
- Watch for volume changes after deploys, retry storms, new tenants and log-level drift.

## Failure modes

| Failure | Symptom | Recovery |
|---|---|---|
| Sampled errors | Error counts fall while users still fail | Disable sampling for errors, restore the missing window, mark historical counts as incomplete |
| Random per-line sampling | Half a request's records are present | Switch to deterministic request/trace sampling and re-check correlation |
| Sampling before redaction | Sensitive value appears in sampler or dropped-record metadata | Redact at the emitter, remove the sampler's copy, re-test the canary |
| Retention longer than policy | Old personal or sensitive data remains | Shorten the stream, delete or anonymise affected data, record the exception |
| Retention shorter than duty | Audit evidence is gone before the required period | Restore from archive if possible, fix the lifecycle rule, record the gap |
| Index everything | Query and storage cost dominates | Reduce indexed fields, move raw data to cheaper storage, re-index only what is queried |
| Debug left on | Volume and cost jump after a deploy | Fix configuration and deployment guard; add a volume alert |
| Sampling used to hide noise | Cost falls but diagnosis gets worse | Remove or aggregate the noisy event instead; keep the signal |

## Verification and completion criteria

- The sampling policy names each event class, the decision rule and the propagation mechanism.
- A fixed synthetic workload produces the expected kept/dropped ratio, and all errors/audit events are present.
- A sampled request is either fully present or fully absent across services.
- The canary is absent from retained and dropped-record metadata.
- Retention has an owner, a trigger, an enforcing mechanism and an expiry check, or is marked unverified.
- The volume model uses measured bytes and is reconciled with a real bill or quota.
- Top event types and top indexed fields are listed with their volume and cost contribution.

Complete when sampling, retention and cost decisions are documented with their evidence limits, and the checks above have run or are explicitly listed as gaps.

## Sources

- OpenTelemetry, *Logs Data Model* (stable; event and resource fields that affect volume), https://opentelemetry.io/docs/specs/otel/logs/data-model/ — accessed 2026-12-07.
- OWASP, *Logging Cheat Sheet* (which events to keep, disposal and retention), https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html — accessed 2026-12-07.
- Google SRE, *The Site Reliability Workbook*, ch. 4 "Monitoring" (2018; logs versus metrics, retention and query trade-offs), https://sre.google/workbook/monitoring/ — accessed 2026-12-07.
- pino, *Asynchronous logging and transports* (buffering, flushing and destination behaviour), https://github.com/pinojs/pino/blob/main/docs/asynchronous.md — accessed 2026-12-07.
