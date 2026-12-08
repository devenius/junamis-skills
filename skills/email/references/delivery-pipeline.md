# Delivery pipeline

## When to load this reference

Load when mapping an email from trigger to recipient, assigning ownership between the family and its children, or diagnosing a message that passed one stage and disappeared at the next. It defines stages and handoffs, not provider configuration.

## Stage model

| Stage | Question | Durable record | Owner |
|---|---|---|---|
| 1. Trigger | What business event or user action creates the intent? | Event id, actor, tenant, timestamp | Product/backend |
| 2. Authorize | Is this permitted for this recipient, stream and tenant? | Decision, policy version | Application |
| 3. Resolve | Which address, locale, preferences and suppression state apply? | Canonical plus original address, preference snapshot | Application/data |
| 4. Render | Which template version and variables produce the message? | Template id, version, variable hash | Template owner |
| 5. Enqueue | Where does the send wait, and what is the idempotency key? | Job id, attempt, key, payload version | `email-operations` |
| 6. Submit | Which provider endpoint, identity and headers carry it? | Provider request id, message id, response | `email-delivery` |
| 7. Accept | Did the provider accept responsibility? | Accepted timestamp, provider status | `email-delivery` |
| 8. Deliver | Did the receiving server accept the message? | Delivery event, recipient server response | `email-operations` |
| 9. React | Bounce, complaint, unsubscribe, open/click or deferral? | Normalized event, raw event reference | `email-operations` |
| 10. Suppress | Which address or tenant must not receive this stream again? | Suppression reason, scope, source, timestamp | `email-operations` |
| 11. Retain | What evidence is kept, for how long, and who may read it? | Retention class, deletion date | `email-security`/`security-privacy` |

A pipeline that records only stage 7 cannot answer whether mail arrived. A pipeline that records only stage 8 cannot prove what was requested or rendered.

## State machine

| State | Meaning | Allowed next states |
|---|---|---|
| Requested | Business intent recorded | Authorized, rejected, cancelled |
| Authorized | Recipient and policy checks passed | Queued, cancelled |
| Queued | Durable job exists | Submitting, cancelled, expired |
| Submitting | Provider call in flight | Accepted, retryable failure, permanent failure |
| Accepted | Provider owns delivery | Delivered, deferred, bounced, complained |
| Delivered | Receiving server accepted | Complained, unsubscribed (later events) |
| Deferred | Temporary recipient or provider delay | Delivered, bounced, expired |
| Bounced | Permanent or exhausted delivery failure | Suppressed, appealed |
| Complained | Recipient marked spam | Suppressed for the applicable stream |
| Suppressed | Must not receive the scoped stream | Re-subscribed (only by an authorized flow) |

Do not collapse `Accepted`, `Delivered` and `Bounced` into one boolean. The distinction drives user support, suppression and provider accountability.

## Identity map

| Identity | Visible to recipient | Used for | Failure if wrong |
|---|---|---|---|
| `From` address | Yes | Authorship and trust | Phishing appearance, DMARC misalignment |
| `From` display name | Yes | Brand or person recognition | Impersonation, spoofing confusion |
| Envelope sender / Return-Path | Usually hidden | SPF, bounces | SPF fail, bounces lost |
| DKIM `d=` | Hidden | Cryptographic responsibility | DMARC fail without aligned signature |
| `Reply-To` | Sometimes | Human replies | Replies bounce or reach the wrong team |
| `Message-ID` | Hidden | Threading and tracing | Broken threads, weak correlation |
| `List-Unsubscribe` | Mailbox UI | Unsubscribe | Complaint increase, legal exposure |
| Tracking domain | Link hover | Click/open measurement | Cookie leakage, brand distrust, blocked links |

One stream, one intentional identity set. Document any exception.

## Handoff contract

For every handoff, write:

- input schema and version;
- owner who answers for failure;
- durability: what survives a process crash and a deploy;
- idempotency key and dedupe retention;
- timeout and retry owner;
- terminal states and dead-letter destination;
- evidence emitted for support and audit.

The application must not call the provider directly from a request path while also claiming a durable queue. Pick one path.

## Cross-child boundaries

| Concern | Family | `email-delivery` | `email-operations` | `email-security` |
|---|---|---|---|---|
| Stream choice and consent basis | Owns | Implements identity | Enforces suppression | Defines abuse and consent controls |
| SPF/DKIM/DMARC records | Decides intent | Implements and verifies | Monitors alignment failures | Sets anti-spoofing policy |
| Templates | Assigns authority | Sends the rendered message | Versions and monitors | Reviews injection and content safety |
| Retries | Sets durability expectation | Provider-call retry semantics | Queue retry, backoff and replay | Ensures no duplicate security side effect |
| Bounces/complaints | Names the stream owner | Receives provider events | Processes, suppresses and reports | Assesses abuse patterns |
| Secrets | Names the boundary | Uses provider credential | Operates rotation rollout | Reviews exposure and tenant scope |

## Failure points to inspect

1. Trigger fires twice because the business event was consumed twice.
2. Authorization passes for the wrong tenant because the recipient lookup was not tenant-scoped.
3. Render silently substitutes an empty variable in a reset link.
4. Enqueue succeeds but the outbox relay never publishes.
5. Submit retries after a timeout even though the provider accepted the first call.
6. Provider accepts, then the recipient defers for hours; the UI says "sent".
7. Bounce event arrives but no worker consumes the webhook.
8. Suppression is written to a different list than the one checked at enqueue.
9. A template edit in the provider dashboard bypasses review.
10. Retention deletes the evidence needed to investigate a complaint.

## Checklist

- [ ] Every stage has an owner and a durable record.
- [ ] Idempotency key derives from the business event, not a random request id.
- [ ] `Accepted` and `Delivered` are separate states.
- [ ] Suppression is checked at enqueue and again before submit where the window is long.
- [ ] Template version is recorded with the send.
- [ ] Provider events are authenticated, deduplicated and replayable.
- [ ] Retention and access rules are named for every record.
- [ ] A provider outage has a defined degradation path.

## Sources

- RFC 5321, *Simple Mail Transfer Protocol*, October 2008 — envelope, relay and delivery semantics. https://www.rfc-editor.org/rfc/rfc5321.html — accessed 2026-12-08.
- RFC 5322, *Internet Message Format*, October 2008 — visible headers and `Message-ID`. https://www.rfc-editor.org/rfc/rfc5322.html — accessed 2026-12-08.
- RFC 9989, *DMARC*, May 2026 — aligned identifiers and policy disposition. https://www.rfc-editor.org/rfc/rfc9989.html — accessed 2026-12-08.
- RFC 9990, *DMARC Aggregate Reporting*, May 2026 — report identifiers and duplicate handling. https://www.rfc-editor.org/rfc/rfc9990.html — accessed 2026-12-08.
- OWASP, *Email Validation and Verification Cheat Sheet*, living page — ownership verification and logging cautions. https://cheatsheetseries.owasp.org/cheatsheets/Email_Validation_and_Verification_Cheat_Sheet.html — accessed 2026-12-08.
