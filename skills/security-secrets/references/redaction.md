# Credential redaction

## When to load this reference

Load when a credential could reach a log, trace, error report, metric, analytics event, support bundle, CI log or queue. It covers where credentials leak, what to remove at the emitter, and how to prove removal. Redaction at the viewer is not enough; the value must not be emitted or stored.

## Emitter inventory

Walk every component that can observe the request or its context.

| Emitter | Typical leak | Control |
|---|---|---|
| Application log | Request body, headers, config dump, exception locals | Structured allowlist; no body or header serialization |
| Access, proxy and CDN log | Full URL with query token, `Authorization`, cookie | Query and header scrubbing at the edge |
| Error tracker | Request object, breadcrumbs, local variables, screenshots | SDK scrubbing plus a server-side filter; disable raw payloads |
| Traces and APM | HTTP client headers, database statement, span attributes | Attribute allowlist; disable header capture |
| Metrics | Token or user ID used as a label | Bounded labels only; never identifiers or secrets |
| Analytics and replay | Form values, URL, storage snapshot, console log | Autocapture off by default; review and mask explicitly |
| Support bundle | Environment dump, config files, log tail | Bundle builder excludes secret paths and redacts patterns |
| CI output | Scanner match, `env` print, `set -x`, stack trace | Masking, no echo, restricted log access |
| Queue and dead letter | Full job payload including credential | Payload schema with secret-free fields; DLQ scrubbing |
| Crash dump and core file | Process memory containing the value | Disable or restrict; rotate if one is shared |
| Shell history and process list | Value passed as an argument or exported | Use a file descriptor or stdin, not an argument; clear history when needed |

## Field policy

| Field | Default | Notes |
|---|---|---|
| `Authorization`, `Proxy-Authorization` | Never emit | Includes bearer, basic and custom schemes |
| `Cookie`, `Set-Cookie` | Never emit | Session and CSRF values are credentials |
| `X-Api-Key` and vendor auth headers | Never emit | Add new vendor headers to the denylist and the test |
| Request and response body | Never emit by default | Capture only behind a time-boxed debug flag |
| Query string | Strip or allowlist parameter names | Reset, invite and signed URLs carry bearer values |
| URL path | Allowlist route templates | Identifiers in paths may be personal data |
| Environment and config | Never dump wholesale | Allowlist safe keys |
| Exception message | Scrub before emit | Drivers and HTTP clients include URLs and headers |
| Stack trace | Keep frames, scrub values | Arguments and locals are the risk |
| Database statement | Parameterize; do not log bound values | Log the statement shape, not parameters |

## Implementation rules

1. **Redact at the source.** A logger filter, error-tracker `beforeSend`, tracing processor and proxy rule must run before persistence. A dashboard mask does not protect the store.
2. **Prefer allowlists.** A denylist misses the next header, field or SDK. Build the event from named safe fields.
3. **Centralize the filter, test it per emitter.** One shared scrubber is easier to audit, but each emitter must prove it is wired in.
4. **Fail closed on uncertainty.** If a field is not classified as safe, omit it rather than guessing.
5. **Do not log the value while debugging.** Use a stable fingerprint or last-four comparison only where policy allows; otherwise use a canary.
6. **Scrub nested structures.** Headers inside arrays, error causes, `fetch` request objects and serialized configs are common misses.
7. **Cover generated artifacts.** Source maps, test reports, coverage output, crash uploads and support exports.
8. **Restrict access to raw telemetry.** Redaction reduces exposure; least privilege limits the consequence of a miss.

## Canary test

1. Generate a synthetic value with a unique, non-secret marker and place it where a real credential would be read.
2. Exercise success, validation failure, upstream timeout, authorization denial and a background retry.
3. Capture logs, traces, error events, metrics, analytics payloads, queue messages, CI output and a support bundle.
4. Assert the canary is absent, or transformed exactly as designed, in every downstream store.
5. Assert the operational fields still exist: request ID, route template, status, duration, error class.
6. Add the assertion to CI; re-run after logger, SDK, framework and proxy upgrades.
7. Record the check, environment and result. Do not claim coverage for an emitter that was not captured.

## Scanner and finding hygiene

- Configure scanners to mask matched values in output; a finding should contain path, rule, commit and type only.
- Restrict who can view findings; a scanner dashboard is a credential index if it shows values.
- Treat a value printed in CI, a ticket or a chat as exposed: revoke and rotate.
- Do not test a discovered credential against a live service to "confirm" it. Report it and let the owner revoke.
- If a scanner captures a value in its own logs, rotate the credential and fix the scanner configuration.

## Common misses

- Framework debug error pages that render settings and request data.
- APM auto-instrumentation capturing outbound headers.
- GraphQL or RPC error extensions echoing input.
- Webhook delivery logs storing the signature secret or full payload.
- Frontend error reporting that includes `localStorage` or the URL.
- Test snapshots and fixtures committed with realistic values.
- Backup and restore scripts that print connection strings.
- Health checks and startup logs that print the effective configuration.

## Sources

- OWASP, *Logging Cheat Sheet*, living page — sensitive data exclusion and logging architecture. https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html — accessed 2026-12-07.
- OWASP, *Secrets Management Cheat Sheet*, living page — detection and leakage response. https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html — accessed 2026-12-07.
- OWASP, *ASVS 5.0*, 2025-05-30 — logging and secret-handling verification. https://owasp.org/www-project-application-security-verification-standard/ — accessed 2026-12-07.
- NIST, *SP 800-53 Rev. 5 including Update 1*, 2020-12-10 — AU-3, AU-9 and SC-12/SC-28. https://csrc.nist.gov/pubs/sp/800/53/r5/upd1/final — accessed 2026-12-07.
- GitHub, *Secret scanning documentation*, living — alert and push-protection handling. https://docs.github.com/en/code-security/secret-scanning — accessed 2026-12-07.
