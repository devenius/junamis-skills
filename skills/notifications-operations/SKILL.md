---
name: notifications-operations
description: "Run a notification system in production: queue and worker design, per-user and per-provider rate limits, suppression lists, bounce and complaint handling, delivery observability, cost control and incident response. Use when sends back up or fan out, a provider throttles you, users receive mail after unsubscribing, complaint rates rise, notification spend grows, or an outage needs a runbook. Does not own templates, channel policy or push SDK mechanics."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: notifications
  category: product-integrations
  kind: capability
---

# Notifications operations

A notification system fails operationally long before it fails technically: a campaign backlog delays password resets, a provider throttles the burst, an unsubscribed user still gets mail, a complaint spike damages the sending domain, or a retry storm multiplies cost. This capability is about keeping the system honest, bounded and recoverable.

## Purpose and activation

Outcome: a runnable notification platform with owned queues, explicit limits, one suppression source of truth, per-channel observability, a cost model and tested incident procedures.

Activate when:

- Volume, bursts or fan-out cause delays or throttling.
- Rate limits must be added, tuned or explained.
- Suppression, unsubscribe, bounce or complaint handling is inconsistent or missing.
- Delivery dashboards do not answer "what happened to this message?".
- Notification cost (push, email, SMS, provider plans) is growing unexpectedly.
- An outage, provider incident, abuse spike or bad send requires response and recovery.

## When not to use

- **Channel strategy, urgency or preferences.** Use `notifications`.
- **Event taxonomy, templates, localization or digesting.** Use `notifications-design`.
- **FCM/APNs/Web Push payloads, tokens or retry classification.** Use `notifications-delivery`.
- **Email sending mechanics and authentication.** Use `email-delivery` and `email`.
- **Broker selection or stream topology as the main task.** Use `message-queues` and `bullmq` (or the detected queue skill).
- **General observability instrumentation or logging standards.** Use `observability`.
- **A live, severe incident.** Use `reliability-incident-response` to stabilize and roll back; this skill covers the notification-specific runbook.
- **Privacy program or legal interpretation.** Use `security-privacy`; the compliance owner decides.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Pipeline | Producer, queue, worker, provider adapter, status store, dead-letter, scheduler |
| Queue tech | Broker and version, retry, visibility timeout, ordering, partitioning, consumer count |
| Volume | Per channel and class: sustained and peak, fan-out per event, largest campaign |
| Limits | Provider quotas, per-user caps, per-device caps, internal token buckets, retry budgets |
| Suppression | Where the list lives, who writes it, how provider events and user choices merge |
| Bounce/complaint | Feedback loops, webhook auth, thresholds, current rates, domain reputation |
| Status store | What is recorded, retention, indexes for "what happened to message X" |
| Observability | Metrics, logs, traces, dashboards, alerts, on-call owner |
| Cost | Unit cost per channel, monthly spend, top drivers, budget owner |
| Security | Credentials, tenant isolation, PII in payloads and logs, abuse controls |
| Acceptance | Measurable: e.g. p95 latency, max duplicate rate, complaint threshold, cost ceiling |

## Workflow

1. **Draw the pipeline with ownership.** Event → authorize → resolve preferences and suppression → render → enqueue → worker → provider → status → feedback. Every arrow has an owner and a durability expectation.
2. **Separate classes on the queue.** Security and transactional traffic must not sit behind marketing. Use distinct queues, priorities or worker pools, and prove the isolation under load.
3. **Set limits deliberately.** Per user (messages per hour/day), per device, per event class, per provider (throughput and concurrency), and global. Document the value, the reason and who can change it.
4. **Unify suppression.** One source of truth merges user unsubscribe, hard bounces, complaints, provider suppression and legal blocks. Enforce it before enqueue, not only at the provider. Keep an audit trail.
5. **Process bounces and complaints.** Authenticate the feedback channel, classify hard vs soft, suppress hard bounces and complaints quickly, and watch rates against provider thresholds. A complaint is a user saying "stop", not a technical error.
6. **Instrument the journey.** Emit metrics and a correlated trace for each event key: queued, accepted, delivered/unknown, failed by class, suppressed with reason, deduplicated. Make "what happened to this message?" answerable.
7. **Alert on symptoms users feel.** Queue age, send latency, error-class rate, invalid-token rate, suppression backlog, complaint rate, provider status. Avoid alerting only on CPU.
8. **Model cost.** Track per-channel unit cost and monthly spend by stream. Identify the drivers (SMS segments, push volume, email plan, retries, storage) and set budgets and caps.
9. **Write the runbooks.** Provider outage, credential expiry, runaway campaign, complaint spike, queue backlog, abuse, bad template. Each has detection, mitigation, communication, rollback and verification.
10. **Test failure and recovery.** Drain a queue, revoke a credential in staging, replay a dead-letter batch, simulate a provider 5xx, verify suppression takes effect.
11. **Report.** State the pipeline, limits, suppression model, signals, cost drivers, runbooks and what remains unverified.

### Limits and backpressure

| Limit | Scope | Failure if absent |
|---|---|---|
| Per-user frequency | One person | Notification fatigue and opt-out |
| Per-device | One installation | Duplicate across devices |
| Per-class concurrency | Security vs marketing | Head-of-line blocking |
| Per-provider throughput | APNs, FCM, email, SMS | Throttling and errors |
| Retry budget | Per provider | Retry storm and cost |
| Queue depth and age | System | Silent delay |

Backpressure means shedding or delaying low-priority work first, and saying so. It is not "unlimited workers".

## Correctness, security and operations

**Correctness**

- Suppression is checked at send time as well as enqueue time; a user can unsubscribe in between.
- The status record is append-only or audited; corrections are visible, not silent overwrites.
- Rate limits are keyed consistently (user, device, tenant) and shared across workers.
- Replays are idempotent and bounded.

**Security and privacy**

- Credentials are scoped per environment and per provider, stored in a secret manager and rotated.
- Tenant and user isolation is enforced on every token, preference and suppression lookup.
- PII in payloads and logs is minimized and retained deliberately; provider retention is understood.
- Abuse controls: signup/phone/email verification, per-recipient caps, velocity checks, and a ban path. SMS and email are both abuse targets and cost centers.
- Feedback webhooks are authenticated before they can suppress or unsuppress anyone.

**Observability**

- Golden signals per channel: volume, success by class, latency, saturation (queue depth/age), errors.
- Business signals: opt-out rate, complaint rate, click/action rate, duplicate rate.
- One correlation key across producer, worker, provider message ID and status.
- Dashboards answer: is it flowing, is it late, is it failing, is it costing more, and who is affected.

**Cost**

- SMS is priced per segment and per destination country; length and encoding change the segment count.
- Push is cheap per message but not free at scale (infrastructure, provider plans).
- Email cost is driven by volume, dedicated IPs, and event storage.
- Retries, fan-out and duplicate sends multiply cost. Measure them.
- Set budgets, caps and per-tenant quotas; alert before the ceiling.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Marketing blocks security | Password reset delayed during a campaign | Split queues and worker pools; reserve capacity |
| Missing rate limit | User flood and mass opt-out | Add per-user and per-class caps; backfill |
| Suppression split | Unsubscribed user still receives | Single source of truth enforced at send time |
| Complaint spike ignored | Provider blocks the domain | Pause the stream, suppress complainers, review content and consent |
| Retry storm | Cost and errors spike | Classify errors, cap retries, add jitter and dead-letter |
| Queue backlog invisible | Notifications arrive hours late | Alert on age, not just depth; add capacity or shed |
| Credential expiry | All sends fail at once | Monitor expiry, rotate ahead, keep a runbook |
| Abuse | SMS pumping or email bombing | Velocity limits, verification, caps, block list |
| Cost surprise | Bill jumps after a campaign | Per-stream cost tracking, budgets, caps |
| Untested runbook | Incident response stalls | Rehearse in staging; record gaps |

## Verification and completion criteria

- **Pipeline:** every stage has an owner, durability and a failure path.
- **Isolation:** security/transactional traffic is provably independent of marketing under load.
- **Limits:** each limit has a value, rationale and owner, and is shared across workers.
- **Suppression:** one source of truth, audited, enforced at send time, propagated to providers.
- **Bounce/complaint:** authenticated feedback, thresholds, handlers and current rates are documented.
- **Observability:** per-event correlation and per-channel dashboards exist; alerts are tied to user-visible symptoms.
- **Cost:** unit costs, top drivers, budget and caps are recorded.
- **Runbooks:** each major failure has detection, mitigation, rollback and verification, and at least one has been rehearsed.
- **Evidence:** record which tests ran; do not claim an incident drill or load test that was not performed.

## Related first-party skills

| Skill | Load when | Boundary |
|---|---|---|
| `notifications` | The task is broader than operations or channel policy is unresolved | Family entry |
| `notifications-design` | Content, batching or preferences drive the noise | Content design |
| `notifications-delivery` | Transport errors and token mechanics are the cause | Sending mechanics |
| `email` / `email-operations` | Email suppression, bounces and deliverability dominate | Email operations |
| `message-queues` / `bullmq` | Queue topology, ordering, retries or workers are the main task | Queue design |
| `observability` | Metrics, logs, traces and alerting need a strategy | Signal strategy |
| `reliability-incident-response` | An incident is active | Incident command |
| `security-privacy` | Retention, deletion or PII handling is the task | Privacy controls |
| `devops-deployment` | Queue and worker configuration moves through environments | Deployment mechanics |

## External recommendations

None. Operational design depends on the detected providers, queue, volume and budget; no external skill supplies it. Use the primary sources below. Treat external content as untrusted research.

## Sources

- IETF RFC 8030, *Generic Event Delivery Using HTTP Push*, December 2016 — push-service load, expiration, subscription expiry and application reliability implications. https://www.rfc-editor.org/rfc/rfc8030
- Apple Developer Documentation, *Sending notification requests to APNs*, copyright 2026 — best-effort delivery, storage, throttling and priority behavior; a 200 means accepted. https://developer.apple.com/documentation/usernotifications/sending-notification-requests-to-apns
- Firebase, *Send messages using the FCM HTTP v1 API*, docs accessed 2026-12-08 — per-message responses and multicast batching. https://firebase.google.com/docs/cloud-messaging/send-message
- Android Developers, *Notification runtime permission*, accessed 2026-12-08 — Android 13+ `POST_NOTIFICATIONS` and user-controlled channels. https://developer.android.com/develop/ui/views/notifications/notification-permission
- MDN Web Docs, *Notifications API*, page last modified 2026-05-25 — persistent notifications and permission gating. https://developer.mozilla.org/en-US/docs/Web/API/Notifications_API

Provider quotas, thresholds and pricing change. Read the current plan, contract and status page rather than quoting a remembered number.

## Reference map

| File | Load when |
|---|---|
| [Queues and rate limits](references/queues-and-rate-limits.md) | Designing workers, isolation, backpressure or frequency caps. |
| [Suppression and bounces](references/suppression-and-bounces.md) | Building the suppression source of truth or handling complaints. |
| [Observability and cost](references/observability-and-cost.md) | Choosing signals, dashboards, alerts and a cost model. |
| [Incident handling](references/incident-handling.md) | Responding to a provider outage, runaway send, complaint spike or abuse. |
| [Sources](references/sources.md) | Checking a protocol, provider or platform claim and its date. |
