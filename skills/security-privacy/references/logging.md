# Logging and analytics

## When to load this reference

Load when logs, traces, error trackers, analytics, session replay or support bundles may contain personal data. It defines what may be emitted, what must be redacted at the source, how long telemetry lives, and how to prove the policy works. It does not operate the logging pipeline; that belongs to the observability skills.

## Ownership boundary

| Decision | Owner |
|---|---|
| Which fields may carry personal data | This skill (privacy requirement) |
| Field allowlist and redaction filter in code | This skill with the emitting team |
| Pipeline, storage, shipper, index and alerting | `observability` (planned) and `observability-logging` (planned) |
| Retention execution for the telemetry backend | Observability team, using the schedule set here |
| Access to raw telemetry | `authentication-authorization` |

State both sides in the design: the emitter must not send the value, and the pipeline must not be the only place it is removed.

## Field policy

Default to structured, allowlisted fields. Denylists miss new fields and vendor auto-capture.

| Class | Examples | Policy |
|---|---|---|
| Never | Passwords, tokens, cookies, authorization headers, private keys, full card numbers, government identifiers | Exclude at the emitter; no debug exception |
| Sensitive | Health, biometric, precise location, sexual orientation, immigration status, children's data | Do not log; if unavoidable, tokenize and restrict access |
| Direct identifier | Email, phone, name, address, account number | Redact, truncate or replace with an internal reference |
| Linkable identifier | User ID, tenant ID, device ID, IP | Log only where needed; consider keyed hashing or truncation |
| Operational | Request ID, route template, status code, duration, error class, region | Allowed; keep cardinality bounded |
| Free text | Error messages, user input, support notes, uploaded filenames | Treat as unsafe; scrub or omit |

Bodies and headers are excluded by default. If a body is required for a specific incident, capture it behind a time-boxed, access-controlled debug flag with its own retention, and record who enabled it.

## Emitter checklist

- Log the route template (`/users/:id`), not the resolved URL with query parameters.
- Do not log query strings; they carry search terms, tokens and reset codes.
- Drop `Authorization`, `Cookie`, `Set-Cookie`, `X-Api-Key` and equivalent headers at the framework or proxy layer.
- Replace email and phone with a stable internal subject reference where correlation is required.
- Truncate or keyed-hash IP addresses; decide the prefix length from the stated purpose, not from a default.
- Avoid putting identifiers in metric labels or span names; use bounded statuses and attribute allowlists.
- Configure the error tracker to scrub request bodies, headers, cookies, local variables and breadcrumbs, and disable screenshot capture unless reviewed.
- Scrub queue payloads and dead-letter queues; a failed message is still a copy.
- Scrub CI output, test reports, support bundles and crash dumps; these are commonly overlooked artifacts.

## Analytics and replay

1. Inventory every SDK and tag manager, including ones added by another team.
2. Read the effective configuration, then capture the real network payload for one synthetic session.
3. Disable autocapture of form values, URLs with identifiers, console logs and network bodies unless each is justified.
4. Gate analytics and replay on the recorded consent or preference scope; do not treat a banner click as consent for every channel.
5. Map downstream destinations: warehouse, CRM, advertising, experimentation and model training.
6. Set retention per destination; analytics events usually need a shorter life than the business record.
7. Document what is intentionally not collected, so a later reviewer does not re-enable it.

Session replay deserves its own review: it can capture every field on the page, including data masked visually but sent in the DOM. Verify masking at capture time, not only in the player.

## Retention

| Telemetry | Starting point | Typical maximum | Enforcing mechanism |
|---|---|---|---|
| Application logs | Emit time | Days to a few weeks | Index or bucket lifecycle |
| Access and proxy logs | Request time | Weeks to months, per security need | Log-store retention |
| Traces and spans | Request time | Days | Backend retention |
| Error events | Event time | Weeks | Project retention setting |
| Analytics events | Event time | Months, per purpose | Warehouse partition or vendor setting |
| Session replay | Session time | Days to weeks | Vendor retention |
| Support bundles | Upload time | Until case closure plus a short tail | Ticket and storage policy |
| Security and audit events | Event time | Longer, per obligation | Immutable store with restricted access |

A security or audit event may need longer retention than product telemetry, but it must still exclude unnecessary personal data and have an owner. "Security needs it" is not a license to keep request bodies for years.

## Redaction tests

1. Create a synthetic subject with a unique, non-secret canary string in each field class.
2. Exercise the paths that log: success, validation error, upstream failure, timeout, authorization denial and background job.
3. Capture logs, traces, error events, analytics payloads, replay metadata and support bundles.
4. Assert the canary and the identifiers are absent or transformed as designed; assert operational fields remain useful.
5. Inspect downstream stores, not only the local console.
6. Add the assertion to CI so a new log line cannot reintroduce the value.
7. Re-run after SDK upgrades, framework majors and logger configuration changes.

## Common blind spots

- Framework debug pages and verbose error modes in staging or production.
- Reverse-proxy and CDN logs that record the full URL and client IP.
- APM and tracing attributes added automatically by instrumentation libraries.
- Exception trackers capturing local variables or HTTP client request objects.
- Queue messages, retries and dead-letter topics.
- Test reports and CI logs that print fixtures or request dumps.
- Support tools that show raw JSON and export it into a ticket.
- Backup and restore logs that enumerate filenames containing identifiers.

## Sources

- OWASP, *Logging Cheat Sheet*, living page — what should not be logged and logging architecture. https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html — accessed 2026-12-07.
- OWASP, *Top 10 Privacy Risks v2.0*, 2021 — operator-sided data leakage. https://owasp.org/www-project-top-10-privacy-risks/ — accessed 2026-12-07.
- OWASP, *ASVS 5.0*, 2025-05-30 — logging and data-protection verification requirements. https://owasp.org/www-project-application-security-verification-standard/ — accessed 2026-12-07.
- NIST, *SP 800-53 Rev. 5 including Update 1*, 2020-12-10 — AU-3 content of audit records and AU-11 retention. https://csrc.nist.gov/pubs/sp/800/53/r5/upd1/final — accessed 2026-12-07.
- NIST, *SP 800-122*, April 2010 — protecting PII confidentiality in operational records. https://csrc.nist.gov/pubs/sp/800/122/final — accessed 2026-12-07.
