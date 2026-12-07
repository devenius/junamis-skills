# Background work sources and version register

## When to load this reference

Load when a claim depends on the queue, scheduler, database or telemetry version; when you need the source behind `SKIP LOCKED`, visibility timeouts, idempotency or dead-letter behavior; or when recording what was and was not verified.

## Discovery commands

Run against the actual project before citing behavior:

```bash
# Runtime and framework versions
node -p "process.version" 2>/dev/null
rg -n '"bullmq"|"amqplib"|"kafkajs"|"@temporalio|"pg"|"mysql2"' package.json pnpm-lock.yaml 2>/dev/null

# Queue and scheduler usage
rg -n "Queue\\(|Worker\\(|cron|schedule|setInterval|background|enqueue|dead.?letter|visibility|lease" src app 2>/dev/null

# Database locking and job tables
rg -n "SKIP LOCKED|FOR UPDATE|advisory_lock|outbox|job_queue|idempotenc" . --glob '!node_modules' 2>/dev/null

# Shutdown handling
rg -n "SIGTERM|SIGINT|graceful|shutdown|drain|close\\(" src app 2>/dev/null
```

Read the lock file, not only `package.json`. A transitive worker library can define retry and lease defaults you never configured.

## Version register

| Component | What to verify | Why it changes the advice |
|---|---|---|
| Queue or broker | Product and installed major | Delayed delivery, dead-letter, visibility, redelivery and ordering differ by product and major |
| Worker library | Version and default retry/lease settings | Defaults may be infinite, zero or hidden in a wrapper |
| Database | Server major and isolation behavior | `SKIP LOCKED` and advisory lock semantics are version- and engine-specific |
| Scheduler | Cron dialect, time zone field, missed-run behavior | `cron` implementations differ on seconds, DST and catch-up |
| Runtime | Language and framework version | Signal handling, cancellation primitives and background task lifetime differ |
| Telemetry | Semantic convention version | Attribute names for messaging are versioned |
| Platform | Termination grace period and probe behavior | Determines how long a worker may drain |

Record the exact versions inspected and the date. Do not present a library default as a platform guarantee.

## Source register

| Source | Supports | Limit |
|---|---|---|
| PostgreSQL, *SELECT* — locking clause | `FOR UPDATE SKIP LOCKED` claim queries | Syntax and behavior depend on server version; confirm the installed major |
| PostgreSQL, *Explicit Locking* — advisory locks | Single-run schedule locks and lock lifetime | Session versus transaction locks behave differently; pool connections matter |
| The Twelve-Factor App, *Admin processes* | One-off and scheduled admin work as first-class processes | Principles, not queue implementation |
| The Twelve-Factor App, *Backing services* | Treating a queue as an attached resource | Silent on delivery semantics |
| OpenTelemetry messaging conventions | Span and metric naming for producers and consumers | Convention version changes; check the current page |
| CloudEvents specification | Event envelope and event identity | Does not define delivery guarantees or dedupe alone |
| AWS Builders' Library, idempotent APIs | Stable keys, dedupe and safe retries | AWS-oriented examples; the method generalizes |
| IETF Idempotency-Key header draft | HTTP-level idempotency key semantics | Draft; not a standard and not a queue feature |
| Amazon SQS visibility timeout | Lease-like visibility and redelivery | SQS-specific values and limits |
| RabbitMQ reliability guide | Publisher confirms, acknowledgements and dead lettering | Product- and version-specific |
| Kubernetes pod lifecycle | Termination grace and `SIGTERM` behavior | Cluster configuration overrides defaults |
| systemd timer documentation | Calendar and monotonic timers | Linux/systemd only; not a distributed scheduler |

## Facts and their limits

- At-least-once means a consumer can see a message more than once. No amount of acknowledgement tuning changes that; only an idempotent effect or a dedupe record does.
- Exactly-once is a property of a specific end-to-end design, often limited to a transactional boundary. A broker claim alone does not make external side effects exactly-once.
- `SKIP LOCKED` lets workers claim different rows without blocking. It does not prevent a stale worker from continuing after its lease expires; fencing or idempotency is still required.
- An advisory lock is held by a database session. A pooled connection returned to the pool while the lock is held can block other work or release at the wrong time.
- Visibility timeout starts when a message is delivered, not when processing starts. Long jobs need heartbeat extension or a longer timeout.
- A dead-letter queue preserves a payload; it does not classify, repair or replay it. Those are operator responsibilities.
- A cron expression without a time zone uses the host or library default. DST transitions can skip or repeat a run.
- Deleting completed-job records early shortens the dedupe window. The retention period is a correctness parameter, not housekeeping.
- A queue depth metric without job age cannot distinguish a large backlog from a stuck consumer.

## Citation format

Use the page title, the version or last-updated date when published, the access date and the canonical URL:

```text
Product documentation, "Page title" (version or last updated; checked YYYY-MM-DD): https://...
```

Mark drafts as drafts. Do not invent a version number or a default. If the installed version cannot be determined, write `unverified` and name what is missing.

## What to record in the report

- Queue or scheduler product and version inspected.
- Database engine and version for claim and lock queries.
- The job types found and the contract table location.
- Policy values chosen and the measurement or requirement behind each.
- Drills run, with environment, command, observed result and date.
- Sources checked, with dates.
- Claims that remain unverified and the evidence needed.

## Sources

- PostgreSQL documentation, *SELECT* (checked 2026-12-07): https://www.postgresql.org/docs/current/sql-select.html
- PostgreSQL documentation, *Explicit Locking* (checked 2026-12-07): https://www.postgresql.org/docs/current/explicit-locking.html
- The Twelve-Factor App, *Admin processes* (checked 2026-12-07): https://12factor.net/admin-processes
- The Twelve-Factor App, *Backing services* (checked 2026-12-07): https://12factor.net/backing-services
- OpenTelemetry, *Semantic conventions for messaging* (checked 2026-12-07): https://opentelemetry.io/docs/specs/semconv/messaging/
- CloudEvents specification (checked 2026-12-07): https://github.com/cloudevents/spec
- AWS Builders' Library, *Making retries safe with idempotent APIs* (checked 2026-12-07): https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/
- IETF, *The Idempotency-Key HTTP Header Field* (Internet-Draft, checked 2026-12-07): https://datatracker.ietf.org/doc/draft-ietf-httpapi-idempotency-key-header/
- Amazon SQS, *Visibility timeout* (checked 2026-12-07): https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-visibility-timeout.html
- RabbitMQ, *Reliability guide* (checked 2026-12-07): https://www.rabbitmq.com/docs/reliability
- Kubernetes documentation, *Pod Lifecycle* (checked 2026-12-07): https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/
- systemd documentation, *systemd.timer* (checked 2026-12-07): https://www.freedesktop.org/software/systemd/man/latest/systemd.timer.html
