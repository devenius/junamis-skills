# Logging

## When to load this reference

Load when configuring Fastify's Pino logger, adding request IDs, redacting headers or personal data, writing custom serializers, or diagnosing log volume, missing fields or credential leakage.

## Defaults to verify

| Setting | Fastify 5 behavior | Consequence |
|---|---|---|
| Logging | Disabled by default | No logs until `logger` is set; it cannot be enabled at runtime |
| Logger | Pino, default level `info` when enabled | Structured JSON unless a transport changes it |
| Request ID | Generated when `requestIdHeader` is `false` | Monotonic IDs unless `genReqId` is supplied |
| Inbound ID | Not trusted by default | Enabling `requestIdHeader` accepts caller input without validation |
| Pretty output | Not included | `pino-pretty` is a separate development dependency |
| Request/response logs | Written when logging is enabled | The default request serializer does not include the body |

These are documented defaults, not universal. Confirm the installed Fastify and Pino versions and any project-specific logger wrapper.

## Field set

Choose a small, stable schema. A suggested baseline:

| Field | Source | Notes |
|---|---|---|
| `level` | Pino | Numeric or label depending on configuration |
| `time` | Pino | UTC or epoch; keep one format across services |
| `reqId` | Fastify request | Propagate to downstream calls; never trust an unvalidated inbound value |
| `method` | Request | Fixed vocabulary |
| `route` | `request.routeOptions.url` | Route pattern, not the raw URL |
| `statusCode` | Reply | Final status |
| `responseTime` | Reply elapsed time | Check the property name for the installed version |
| `err.type` / `err.message` / `err.stack` | Error serializer | Stack in logs, not in the HTTP response |
| `service` / `version` / `commit` | Deployment metadata | Useful for correlating a release; not in a public health body |

Add tenant, user or order identifiers only when a retention and access decision exists. They raise cardinality and privacy exposure.

## Correlation

- Generate a request ID at the edge or in the process. If an inbound `X-Request-Id` is accepted, validate length and character set first; otherwise a client can inject newlines, huge values or misleading IDs.
- Keep the ID in the request-scoped child logger. `request.log` already carries request context.
- Propagate the same ID to outbound HTTP, queue messages and database comments when the client library supports it. A correlation ID that stops at the first hop is decoration.
- For distributed tracing, keep trace and span IDs distinct from the request ID unless the project has decided they are the same.
- Do not put the ID in a response header unless clients are expected to use it and caching behavior is understood.

## Redaction

Pino redaction is applied when the log entry is written. Configure paths for the shapes actually logged:

- `req.headers.authorization`
- `req.headers.cookie`
- `res.headers['set-cookie']`
- API key headers and query parameters
- password, token, secret and refresh-token fields in logged objects
- personal data fields that the retention policy forbids

Redaction is not a substitute for not logging a value. A redacted path still tells an attacker that the field exists and may be bypassed by logging the same value under a different key or as a formatted string.

Custom serializers must not throw. A serializer that accesses a missing property or calls a method on a partially constructed reply can crash the process. Guard optional properties.

## Body and query logging

The request serializer runs before the body is parsed, so it cannot include the body. To log a parsed body:

1. Add a `preHandler` hook after validation.
2. Log only the fields needed for diagnosis.
3. Redact first, including nested objects and arrays.
4. Disable body logging for authentication, payment, health and file-upload routes.
5. Cap size and sampling; a large body in a log line is an availability and cost problem.

Query strings can contain tokens, emails and search terms. Log the route pattern and a redacted query object, not the raw URL.

## Development versus production

- Development: `pino-pretty` as a transport is acceptable and useful. It is not part of the production dependency path unless deliberately installed.
- Production: JSON to stdout, collected by the platform. Do not write to local files that a container will discard.
- Tests: silence logs or use a test transport; asserting on pretty output is brittle and slow.
- Do not enable debug logging globally to investigate one route. Use route-level `logLevel` or a temporary, reviewed change.

## Log levels

| Level | Use |
|---|---|
| `fatal` | Process cannot continue |
| `error` | Request or operation failed and needs attention |
| `warn` | Degraded behavior, retry, deprecated usage |
| `info` | Lifecycle and one line per request in most services |
| `debug` | Diagnostic detail, usually off in production |
| `trace` | Very high volume; never on by default |

A 4xx is usually `info` or `warn`, not `error`; a flood of 401s is a security signal, not necessarily an application exception. Reserve `error` for failures the team intends to act on.

## Volume and cost

- One request line plus errors is a common baseline. Per-step logging multiplies volume and rarely improves diagnosis.
- Sample high-volume success paths if the platform charges per event, but never sample errors blindly.
- Exclude health and readiness probes from request logging or log them at `debug`; probe traffic can dominate volume.
- Truncate large error messages and avoid logging a full upstream response body.
- Review retention. Long retention of identifiers or IP addresses is a privacy decision, not only a cost decision.

## Verification

- Send a request with `Authorization`, `Cookie` and a token-like query parameter; assert the emitted log line does not contain the secret values.
- Trigger a validation error and a thrown error; assert the error code is logged, the stack is server-side only, and the HTTP body has no stack.
- Confirm the request ID is present on every line for one request and propagated to a downstream call.
- Confirm health probes do not flood the production log stream.
- Check that a custom serializer does not throw when the reply is only partially constructed.

## Sources

- Fastify, *Logging*, v5.12.8 docs, https://fastify.dev/docs/latest/Reference/Logging/ — accessed 2026-12-08.
- Fastify, *Factory* (`requestIdHeader`, `genReqId`, `logger`, `disableRequestLogging`), https://fastify.dev/docs/latest/Reference/Server/ — accessed 2026-12-08.
- Pino, *Redaction*, https://getpino.io/#/docs/redaction — accessed 2026-12-08.
- Pino, *API* and *Serializers*, https://getpino.io/#/docs/api — accessed 2026-12-08.
