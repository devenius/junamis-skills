# Monitoring and failover

## When to load this reference

Load when defining delivery health signals, alerts, template drift controls, or a secondary-provider failover. It assumes queue, suppression and bounce policy are already defined.

## Signal model

| Layer | Signal | Question |
|---|---|---|
| Queue | Depth, oldest age, attempts, dead letters | Is work waiting or failing? |
| Provider | Accept rate, latency, `429`/`5xx`, request id | Is the provider taking our calls? |
| Delivery | Delivered, deferred, bounced, complained | Did the recipient server accept it? |
| Engagement | Unsubscribe, complaint, click (if collected) | Is the audience reacting badly? |
| Suppression | Growth by source and scope | Are we burning the list? |
| Template | Render errors, version, drift | Is the content correct? |
| Webhook | Newest event age, lag, signature failures | Is state current and authentic? |
| Domain | SPF/DKIM/DMARC pass rates from aggregate reports | Is authentication healthy? |

Report per stream. A global "sent" metric hides a failing security stream behind a healthy campaign.

## Baselines and alerts

1. Establish a baseline from the stream's own history, not an external benchmark.
2. Alert on a sustained deviation or a hard threshold tied to user impact.
3. Include the stream, provider, domain and template version in the alert context.
4. Route to a named owner with a runbook.
5. Review and delete alerts nobody acts on.

| Alert | Symptom | First check |
|---|---|---|
| Security mail queue age | Reset or verification delayed | Worker health, provider throttle, priority starvation |
| Provider accept drop | `401`, `403`, `5xx` or quota | Credential, account status, status page |
| Delivery drop with accept stable | Accepted but not delivered | Deferrals, recipient domain, content/reputation |
| Hard-bounce spike | List quality or validation failure | Import source, signup validation, list age |
| Complaint spike | Audience rejects content or consent | Campaign, frequency, unsubscribe visibility |
| Webhook lag | Events not arriving | Endpoint, auth, provider retry/disable state |
| Template error | Render fails for a locale or variable | Registry version, missing translation, bad variable |
| DMARC failure rise | Alignment or sender inventory changed | Aggregate reports, new sender, DNS record |

## Template drift

Drift is a production copy change outside the registry. Detect it by:

- comparing the provider template hash or version with the registry;
- requiring API-managed deployment for transactional templates;
- restricting dashboard edit rights;
- alerting on a version mismatch at send time;
- snapshot-testing rendered output per locale.

When drift is found, restore the registry version, identify who changed it and why, and decide whether the registry or the provider is authoritative going forward.

## Failover design

| Decision | Options | Rule |
|---|---|---|
| Trigger | Provider outage, quota exhaustion, contract end | Written, observable, authorized |
| Scope | One stream, one tenant, all mail | Start with the smallest viable scope |
| Secondary readiness | Cold, warm, active-passive | Warm at minimum: domain, auth, credentials, templates |
| Domain | Same domain or new subdomain | Same domain preserves links; new subdomain isolates reputation |
| Suppression | Shared or exported | Must be current before the switch |
| In-flight messages | Drain, transfer or abandon | Never send the same message from both |
| Switch mechanism | Config flag, DNS, application route | Tested and reversible |
| Reconciliation | Provider lookup or ledger | Required for ambiguous messages |
| Rollback | Return to primary | Tested with the same care |

## Double-send prevention

- Use one shared idempotency ledger across providers, keyed by business event and recipient.
- Switch routing; do not fan out to both providers for the same stream.
- Drain or freeze the primary queue before enabling the secondary.
- Reconcile messages that were in flight during the switch.
- Keep the old provider's event consumer active until its retry window closes.
- Test the switch with a canary recipient and a distinct template version.

## Failover runbook outline

1. Confirm the trigger and scope; record the incident or change id.
2. Freeze new claims on the affected primary stream.
3. Verify secondary domain authentication, credentials and suppression freshness.
4. Enable the secondary route for the canary cohort.
5. Confirm accept, delivery and event ingestion.
6. Expand scope in steps; watch queue age, bounces and complaints.
7. Reconcile in-flight and ambiguous messages.
8. Communicate status and the next decision point.
9. When returning, reverse in the same order and keep the secondary warm.

## Drill record

| Field | Content |
|---|---|
| Drill | Queue, throttle, bounce, complaint, webhook, template, failover |
| Environment | Isolated or production canary |
| Time and operator | Who ran it |
| Expected | The documented behavior |
| Observed | Actual result |
| Passed / failed / not run | Explicit status |
| Follow-up | Owner and date |

A failover that has never been exercised is a hypothesis. Say so.

## Sources

- RFC 9989, *DMARC*, May 2026 — authentication health and policy. https://www.rfc-editor.org/rfc/rfc9989.html — accessed 2026-12-08.
- RFC 9990, *DMARC Aggregate Reporting*, May 2026 — report-based domain monitoring. https://www.rfc-editor.org/rfc/rfc9990.html — accessed 2026-12-08.
- RFC 8460, *SMTP TLS Reporting*, September 2018 — transport failure visibility. https://www.rfc-editor.org/rfc/rfc8460.html — accessed 2026-12-08.
- RFC 9110, *HTTP Semantics*, June 2022 — status classes and `Retry-After`. https://www.rfc-editor.org/rfc/rfc9110.html — accessed 2026-12-08.
- Twilio SendGrid, *Event Webhook Reference*, modified 2026-11-05 — delivery, deferral, bounce and complaint event taxonomy. https://www.twilio.com/docs/sendgrid/for-developers/tracking-events/event — accessed 2026-12-08.
- Postmark, *Webhooks overview*, living page — event-type health, retries and disable behavior. https://postmarkapp.com/developer/webhooks/webhooks-overview — accessed 2026-12-08.
