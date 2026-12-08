# Log redaction

## When to load this reference

Load when a log event, request middleware, serializer, error handler, transport or support bundle could carry a credential or personal data, or when you must prove that a redaction control works. The policy question — which data may be collected — belongs to `security-secrets` and `security-privacy`; this reference covers removal at the emitter and evidence that removal survived every sink.

## Data classes and default action

| Class | Examples | Default at the log emitter |
|---|---|---|
| Authentication credential | `Authorization`, `Proxy-Authorization`, API keys, bearer tokens | Never emit |
| Session material | `Cookie`, `Set-Cookie`, session IDs, CSRF tokens | Never emit |
| Secrets and key material | Passwords, private keys, connection strings, signing secrets | Never emit |
| Personal data | Email, phone, address, government ID, precise location, IP | Omit unless a documented purpose requires it; prefer an internal user key |
| Sensitive personal data | Health, biometric, financial account, vulnerable-person data | Never emit in application logs without an approved purpose and retention |
| Request/response body | Form values, uploads, free text, model prompts | Omit by default; capture only behind a time-boxed debug flag |
| URLs and query strings | Reset tokens, signed URLs, invite codes, search terms | Strip userinfo; allowlist query parameter names; log the route template, not the raw URL |
| Error text | Driver messages, HTTP client errors, validation echoes | Scrub before emit; error messages routinely contain the value that caused the failure |

Identifiers that are not obviously personal can still be sensitive: an account number, a stable device ID or a tenant ID may identify a person or reveal business volume. When in doubt, omit the value and keep a bounded surrogate.

## Emitter inventory

A control is only as good as the least-inspected emitter. Walk the path from the call site to every store.

| Emitter | Typical leak | Control and proof |
|---|---|---|
| Application logger | Merged request object, config dump, exception locals | Field allowlist at the call site; test success and error paths |
| Request/response middleware | Headers, body, full URL | Log method, route template, status, duration only; never serialize the request object wholesale |
| Error serializer | Message, stack, `cause`, driver fields | Scrub message and nested causes; keep frames but not argument values |
| Child logger / bound context | User object, tenant record, feature payload | Bind only opaque IDs; a child logger must not remove the parent's redaction |
| Error tracker | Breadcrumbs, request object, local variables, screenshots | SDK scrubbing plus a server-side filter; disable raw payload capture |
| Support bundle | Environment dump, config files, log tail, database URL | Exclude secret paths; redact patterns; test the generated bundle |

## Allowlist, not denylist

Build each event from named safe fields. A denylist misses the next header, SDK field or nested object; an allowlist fails closed.

```js
logger.info({
  event: 'user.login.failed',
  request_id,
  trace_id,
  'http.route': '/login',
  'http.response.status_code': 401,
  error_type: 'invalid_credentials',
}, 'login failed');
```

Do not pass an externally supplied object as the top-level merge object or as child bindings: its keys become top-level fields and can collide with `level`, `time`, `msg` or a security field. If the object is needed, contain it under one application-controlled key and redact or sanitize it first.

## pino specifics

`pino` supports `redact` as an array of paths or an object with `paths`, `censor` and `remove`. Paths use JavaScript dot and bracket notation and may use wildcards. Important limits:

- Redaction applies to matching object properties, not to arbitrary text embedded in the message string or a value already serialized into a string.
- `serializers` can re-introduce data. A request serializer that includes headers will emit `authorization` unless the redaction path covers it.
- A child logger's `redact` option **overrides** the parent's paths. Creating a child with `redact: []` silently removes the protection for that child.
- `censor` can be a string or a synchronous function; `remove: true` deletes the key. Never let user input define paths or the censor function.
- Logging an `Error` uses the error serializer and can include message, stack, type and cause; scrub them as data.

A minimal shape:

```js
const logger = pino({
  redact: {
    paths: ['req.headers.authorization', 'req.headers.cookie', 'password', '*.token'],
    censor: '[REDACTED]',
  },
  serializers: {
    err: (err) => ({ type: err.name, message: scrub(err.message), stack: scrub(err.stack) }),
  },
});
```

Confirm the installed `pino` major's path syntax and child behaviour in its documentation; do not assume that a configuration copied from another service covers the fields this service emits. `hooks.streamWrite` can rewrite the serialized line as a last-resort safety net, but it can corrupt JSON and must not be the only control.

## Canary test

1. Generate a synthetic value with a unique marker that is safe to detect, and place it in every field a real secret or personal value would occupy: authorization header, cookie, query parameter, body field, error message, exception cause, job payload and config dump.
2. Exercise success, validation failure, upstream timeout, authorization denial, retry and background processing.
3. Capture stdout, the collector payload or store query, the error tracker, metrics (labels must not contain the canary), the support bundle and CI output.
4. Assert the canary is absent or transformed exactly as designed in every sink, and that `request_id`, route, status, duration and error class remain.
5. Assert a newline/CR payload cannot create a second record or a forged identity.
6. Add the assertion to CI and re-run after logger, SDK, framework, proxy and collector upgrades.

Record the sink, environment, date and result. A green unit test on the logger configuration is not proof that the store is clean.

## Common misses

- Framework debug pages and startup logs that print the effective configuration.
- APM or tracing auto-instrumentation capturing outbound request headers.
- GraphQL/RPC error extensions echoing input values.
- Webhook delivery logs storing the signature secret or the full payload.
- Test snapshots, fixtures and seed scripts committed with realistic values.
- Backup, restore, rotation or archival jobs copying an unredacted file.

## Failure modes

| Failure | Symptom | Recovery |
|---|---|---|
| Denylist gap | A new header or field appears in the store | Move to an allowlist, purge affected records, extend the canary |
| Child logger override | A subsystem leaks a field the parent redacts | Remove the override, centralize child construction, add a per-child test |
| Serializer leak | Request/error object includes headers or locals | Replace with a field-by-field serializer, re-run the canary |
| Viewer-only mask | Raw store, export or backup still contains the value | Redact at the emitter, purge downstream copies, verify each sink |
| Debug flag left on | Body/header capture appears after an incident | Time-box the flag, require an owner, alert on its state |
| Canary tests only stdout | Collector, tracker or bundle still leaks | Capture every sink in the test and record which were not captured |

For a live credential leak, revocation comes before cleanup: see `security-secrets`. For personal data, follow the deletion and evidence rules in `security-privacy`; do not run an unscoped production delete from this skill.

## Verification and completion criteria

- Every in-scope emitter has a named control and a canary result.
- The canary is absent from every captured sink on success, failure, timeout, retry and background paths.
- Operational fields survive redaction.
- No secret or personal value is used as a metric label, and no raw body/header is emitted by default.
- The redaction test runs in CI and covers nested objects, error causes and child loggers.
- Residual copies that could not be checked are listed with the reason.

## Sources

- OWASP, *Logging Cheat Sheet* (data to exclude, injection, verification and protection), https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html — accessed 2026-12-07.
- OWASP, *Secrets Management Cheat Sheet* (leak response and detection), https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html — accessed 2026-12-07.
- pino, *Redaction* (path syntax, censor, remove and caveats), https://github.com/pinojs/pino/blob/main/docs/redaction.md — accessed 2026-12-07.
- pino, *API documentation* (`redact`, child logger override, serializers and `errorKey`), https://github.com/pinojs/pino/blob/main/docs/api.md — accessed 2026-12-07.
