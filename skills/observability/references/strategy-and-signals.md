# Strategy and signal selection

## When to load this reference

Load this when you must decide which telemetry to collect, how the signals relate, or how the collection path is owned. It is the working detail behind the family workflow; it does not teach an SDK or a query language.

## 1. Turn questions into requirements

For each question, record what a good answer looks like. Vague goals produce dashboards that nobody uses.

| Question type | Example | Required properties |
|---|---|---|
| Detect | "Is checkout failing for users?" | Low-latency aggregate, user-facing denominator, alertable |
| Diagnose | "Which dependency slowed this request?" | Per-request causality, service and operation identity, timing |
| Attribute | "Which tenant, release or region is affected?" | Bounded dimensions that exist in the data, not inferred later |
| Audit | "Who changed this role and when?" | Integrity, complete events, access control, retention |
| Capacity | "Are we approaching a resource limit?" | Trend, saturation signal, known unit and source |
| Cost | "Which service drives ingestion cost?" | Volume attribution by service or tenant, billing unit |

Attach a freshness requirement (seconds, minutes, hours) and a retention requirement to each. A question that needs an answer in seconds cannot be served by a batch export that lands in an hour.

## 2. Compare the signals

| Signal | Strength | Limitation | Typical question |
|---|---|---|---|
| Metric | Cheap aggregation, alerting, trend and rate | Loses per-request detail; cardinality is expensive | Rates, errors, saturation, SLO ratios |
| Log / event | Rich discrete detail, flexible fields, audit trail | Volume and cost; aggregation is expensive; schema drift | "What exactly happened?" and state changes |
| Trace | Causality across services, span timing, dependency path | Sampling and propagation gaps; not a complete event record | "Where did this request spend time?" |
| Profile | Code-level CPU, memory or allocation attribution | Overhead and interpretation cost; not request-scoped by default | "Where inside the process is the resource going?" |
| Synthetic check | External user perspective, known script | Limited coverage; can be blocked or served differently | "Is the journey working from outside?" |
| RUM / client telemetry | Real user experience and device context | Client sampling, privacy and delivery gaps | "What do real users experience?" |

The signals are complementary. Metrics tell you that something changed; traces and logs tell you where and why; profiles explain resource use; synthetics catch what internal telemetry cannot see.

### Selection rules

1. Use a metric for anything that must be aggregated, alerted on or trended cheaply.
2. Use a trace when the question is causal and crosses a process boundary.
3. Use a structured log or event when the detail is discrete, rare or needed for audit.
4. Use a profile when the question is where CPU, memory or allocation goes inside a process.
5. Use a synthetic check when the user path must be observed from outside the platform.
6. Add a second signal only when it answers a question the first cannot. Duplicating the same fact across signals increases cost without adding evidence.

## 3. Design the correlation contract

Correlation is a data contract, not a dashboard feature. Define it once and enforce it at collection.

| Field | Purpose | Where it appears | Owner |
|---|---|---|---|
| Service name | Groups telemetry by logical service | Resource attributes, metric labels, log fields, span resource | Service team |
| Environment | Separates production, staging and test | Resource attributes and metric labels | Platform team |
| Service version | Ties behaviour to a release | Resource attributes and deployment marker | Service team |
| Deployment or change marker | Correlates a step change with a rollout | Events, logs, dashboard annotations | Delivery team |
| Trace ID | Joins a request across services | Trace context, log records, exemplars | Instrumentation owner |
| Span ID | Identifies the operation within a trace | Trace context and log records | Instrumentation owner |
| Request or correlation ID | Joins non-traced paths and user reports | Logs, gateway headers, support tooling | Service team |
| Tenant or account key | Attributes impact and cost, when bounded and permitted | Metric labels only if cardinality is controlled; otherwise logs or traces | Service and security owners |

Rules:

- Propagate identifiers; do not regenerate them at each hop. A locally generated request ID cannot join a distributed trace.
- Use the installed semantic conventions for standard attributes and names. A parallel naming scheme breaks cross-service queries and vendor integrations.
- Do not put unbounded values in metric labels or span names. User IDs, full URLs, error strings and email addresses create cardinality and privacy problems.
- State which fields are mandatory and test one known request end to end.
- Version the contract. A field rename is a breaking change for queries, dashboards and alerts.

## 4. Choose the collection architecture

| Pattern | How it works | Fits | Trade-off |
|---|---|---|---|
| Direct export from each service | SDK sends to the backend | Small estate, one backend, simple ownership | Credentials and retry logic spread across services; migration is hard |
| Agent per host or pod | Local agent receives and forwards | Host-level logs and metrics, buffering | Another component to operate; configuration drift |
| Gateway or collector tier | Services send to a collector; collector processes and exports | Multiple backends, sampling, redaction, batching, fan-out | Collector capacity and configuration become critical |
| Sidecar per workload | Collector instance beside the workload | Strong isolation and per-workload policy | Resource overhead and orchestration complexity |
| Polling or scrape | Backend pulls metrics from endpoints | Stable scrape targets and standard exposition | Discovery, scaling and short-lived jobs are harder |

The architecture should make the common path boring: bounded memory, retry with backoff, a drop policy, and a way to see whether telemetry is being lost. Do not put an unbounded queue in the request path.

### Deployment shape: lightweight agent or distributed stack

The shape is a coarser decision than the collection pattern: how much of the pipeline lives on one host versus in a scaled, multi-service backend. The table is judgment guidance, not a product limit.

| Signal | Lightweight per-host agent | Distributed stack |
|---|---|---|
| Node count | One host to roughly a few dozen | Dozens to thousands, many teams |
| Primary need | Host, container and database health; per-second diagnosis | Application SLOs, long retention, logs and traces at scale |
| Signals | Metrics first; logs and traces optional | Metrics, logs, traces and profiles, scaled separately |
| Retention | Days to months on tiered local disk | Months to years, usually object storage |
| Query fluency | Dashboard-first | Query languages expected (for example PromQL, LogQL or TraceQL) |
| Operations budget | One agent plus maybe a parent tier | Several stateful components, HA, storage and upgrades |
| Multi-team isolation | Weak | Tenants, RBAC and separate retention |
| Data residency | Data stays on your infrastructure by default | Depends on self-hosted versus managed backend |

The family workflow holds the decision procedure. Whatever the answer, record the decision, the rejected alternative and the trigger that would force a revisit; a shape chosen for today's fleet becomes a cost or a bottleneck when the fleet, the signal mix or the team count changes.

### Pipeline stages and ownership

| Stage | Question | Failure to plan for |
|---|---|---|
| Collection | What is emitted, by which library or agent? | Missing fields, duplicate collection, version drift |
| Processing | Is data batched, filtered, sampled, redacted or enriched? | Processor overload, order dependence, dropped attributes |
| Export | Which protocol, endpoint, credentials and retry policy? | Backend outage, auth expiry, egress cost |
| Storage | Which retention tier and index? | Cost growth, slow queries, deletion gaps |
| Query and use | Which dashboards, alerts and investigations consume it? | Orphaned dashboards, unowned alerts |
| Governance | Who approves a new signal or dimension? | Cardinality and cost creep |

Name an owner per stage. A collector that nobody owns is a single point of failure for every incident.

## 5. Define what not to collect

A credible strategy has exclusions:

- secrets, tokens, credentials, session cookies and full authentication headers;
- unbounded personal data, payment data or user content that is not required for the question;
- duplicate request logs when traces and metrics already answer the question;
- high-cardinality identifiers in metric labels;
- debug-level logs left on in steady state;
- data whose retention or residency has no approved policy.

Record the exclusion and the reason. "We might need it later" is not a retention policy; it is an unbounded cost.

## 6. Strategy record

```text
Questions and owners:
Signals per question:
Correlation fields and enforcement point:
Collection path and stage owners:
Sampling and retention per signal:
Excluded data and reason:
Cost boundary and billing unit:
Known gaps and unverified paths:
```

The record is the deliverable. A diagram without owners, retention and cost is a sketch.

## Sources

- OpenTelemetry, *Signals* (accessed 2026-12-07): https://opentelemetry.io/docs/concepts/signals/
- OpenTelemetry, *Semantic Conventions* (version 1.45.0, accessed 2026-12-07): https://opentelemetry.io/docs/specs/semconv/
- OpenTelemetry, *Sampling* (accessed 2026-12-07): https://opentelemetry.io/docs/concepts/sampling/
- W3C, *Trace Context* (referenced 2026-12-07): https://www.w3.org/TR/trace-context/
- Prometheus, *Metric and label naming* (accessed 2026-12-07): https://prometheus.io/docs/practices/naming/
- OWASP Cheat Sheet Series, *Logging* (referenced 2026-12-07): https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html
