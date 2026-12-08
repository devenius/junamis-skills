# Suppression and bounces

Suppression is the list of people you must not contact. It is a legal, ethical and deliverability control. Keep exactly one enforceable source of truth.

## Sources that feed suppression

- User unsubscribe (channel or global).
- Hard bounce (invalid address or token).
- Complaint (user marked as spam).
- Provider-level suppression.
- Legal or regulatory block.
- Account deletion.
- Abuse or fraud block.

Merge them with a reason, a timestamp and an origin. Never lose the reason; "why is this address suppressed?" must be answerable.

## Enforcement point

Check suppression:

1. At enqueue, to avoid useless work.
2. At send time, because the user may have changed their mind in between.

Provider suppression alone is not enough: it is per provider and lost when you migrate. Your store is authoritative; push changes to the provider as a defense in depth.

## Bounces

| Type | Meaning | Action |
|---|---|---|
| Hard | Permanent invalid address/recipient | Suppress immediately |
| Soft | Temporary (mailbox full, deferred) | Retry with a cap; suppress after repeated failures |
| Blocked | Provider policy rejection | Investigate content, reputation, authentication |
| Complaint | Recipient marked spam | Suppress, review consent and content |

For push, the analog is an invalid or unregistered token: remove it. Do not confuse a temporary provider error with a dead token.

## Complaints

A complaint means a person did not want the message. Treat it as a signal, not noise.

- Authenticate the feedback channel (signature or origin) before acting.
- Suppress promptly.
- Watch the rate against provider thresholds; a rising rate can get the domain blocked.
- Review the stream's consent, frequency and content. Suppressing the individual is necessary but not sufficient.
- Keep a record for audits.

## Unsubscribe

- One click where required, working without login.
- Honor it across all streams covered by the consent, and record what was unsubscribed.
- Do not use a confirmation maze or dark patterns.
- Security and legally required messages have separate rules; the compliance owner decides.

## Audit and deletion

- Keep an audit log of suppression changes with actor and reason.
- Propagate account deletion to providers and backups per the retention policy.
- Never resurrect suppressed recipients during a data restore without replaying the suppression log.

## Testing

- Unsubscribe between enqueue and send; confirm it is not sent.
- Hard bounce; confirm suppression.
- Complaint webhook with a bad signature; confirm it is rejected.
- Provider migration; confirm suppression carries over.
