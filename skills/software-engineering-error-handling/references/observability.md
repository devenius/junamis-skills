# Observability: logs, correlation, redaction, and user messages

Load this when designing what a failure records and what a person sees.

## Two audiences, two artifacts

| Audience | Artifact | Contains |
|---|---|---|
| Operator / developer | Logs, traces, metrics | Cause, stack, dependency response, correlation ID, structured fields |
| End user | Error response, UI message, email | Plain description, a next step, a reference ID |

Never collapse them. A user message that contains a stack trace leaks internals; a log that contains only the user message loses the cause.

## Logging a failure

Log **once**, at the boundary that decides the outcome, and include:

- A stable event name and severity.
- The error class and code.
- The operation and the resource identifiers, bounded in size.
- The correlation or trace ID.
- The preserved cause, in a field the log pipeline can index.
- Whether a retry or fallback happened, and the attempt number.

Do not log-and-rethrow at every layer; that produces duplicate noise. Either handle it or let it propagate.

## Correlation

- Generate or accept a request ID at the edge, propagate it through every call, and return it to the user.
- Prefer an existing tracing standard over a bespoke header.
- Keep IDs opaque and non-sensitive; an ID must not encode a user, email, or account number.
- Log the same ID in the user message so support can join the two.

## Redaction

Assume logs, traces, and error payloads are broadly readable and long-lived.

Never record: passwords, tokens, API keys, cookies, session IDs, private keys, full connection strings, or personal data that policy forbids.

Practices:

- Redact at the source (a serializer with an allow-list) rather than grepping later.
- Prefer allow-listing fields over deny-listing secrets; new fields default to excluded.
- Sanitize values that can carry control characters to prevent log injection.
- Hash or truncate identifiers when a link is needed but the value is sensitive.
- Treat third-party error text as untrusted: it may echo a request body containing a secret.
- If a secret is logged, rotation comes first; deleting the line does not un-expose it.

## User-facing messages

A good message says what happened, in the user's terms, and what to do next.

- **Do**: "We couldn't save your changes. Try again, or contact support with reference 7f3a-2210."
- **Don't**: "SQLSTATE[23505]: duplicate key violates constraint users_email_key".
- Map classes to a small, stable set of messages and status codes; do not expose the raw error.
- Keep validation messages specific and safe (field-level, no reflected HTML).
- For security-sensitive failures, avoid confirming whether an account exists or which factor failed.
- Make the reference ID copyable, and make sure it actually resolves to the log line.

## Alerting

- Alert on **symptoms** (error rate, latency, saturation) rather than on every exception.
- Separate pages (user impact) from tickets (a bug to fix).
- Avoid high-cardinality labels (user ID, request ID) in metrics; put them in logs and traces.
- Give each alert a runbook entry or an owner.

## Testing observability

- Assert that a failure path emits the expected event and fields.
- Assert that a known-sensitive value is absent from captured output.
- Assert that the user message is stable and contains the reference ID.
- Review one real log line for each new failure path; if it would not help you debug at 3 a.m., improve it.
