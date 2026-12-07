# NestJS error envelopes, redaction and audit

## When to load this reference

Load when failures return inconsistent bodies, validation errors become `500`, framework `404`s bypass the application shape, or responses and logs expose stack traces, SQL, tokens or personal data. It designs the filter and the envelope; it does not choose the API's status policy, which belongs to `api-design-rest`.

## 1. Error taxonomy

| Class | Example | Status | Envelope code |
|---|---|---|---|
| Malformed syntax | Unparseable JSON, bad cursor encoding | `400` | `MALFORMED_REQUEST` |
| Validation | Missing field, wrong type, out-of-range | `400` or `422` | `VALIDATION_FAILED` |
| Authentication | Missing, expired or invalid credentials | `401` | `UNAUTHENTICATED` |
| Authorization | Known principal, rule denies | `403` or `404` | `FORBIDDEN` / `NOT_FOUND` |
| Absent resource | No record in scope | `404` | `NOT_FOUND` |
| Conflict | Duplicate key, stale version, state conflict | `409` | `CONFLICT` |
| Precondition | Failed `If-Match` | `412` | `PRECONDITION_FAILED` |
| Payload too large | Body, file or parts over limit | `413` | `PAYLOAD_TOO_LARGE` |
| Unsupported media | Wrong `Content-Type` | `415` | `UNSUPPORTED_MEDIA_TYPE` |
| Rate limited | Throttler denial | `429` | `RATE_LIMITED` |
| Dependency failure | Upstream timeout, store unavailable | `502`/`503`/`504` | `DEPENDENCY_UNAVAILABLE` |
| Unexpected | Bug, unhandled exception | `500` | `INTERNAL_ERROR` |

Choose `400` versus `422` once with `api-design-rest` and apply it to every endpoint. Never use `500` for a validation or authorization failure.

## 2. One global filter

```ts
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  constructor(
    private readonly httpAdapterHost: HttpAdapterHost,
    private readonly logger: Logger,
  ) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const { httpAdapter } = this.httpAdapterHost;
    const ctx = host.switchToHttp();
    const status = exception instanceof HttpException
      ? exception.getStatus()
      : HttpStatus.INTERNAL_SERVER_ERROR;
    const body = toEnvelope(exception, status, requestId(ctx.getRequest()));

    logSafely(this.logger, exception, status, requestId(ctx.getRequest()));
    httpAdapter.reply(ctx.getResponse(), body, status);
  }
}
```

Register with `APP_FILTER` so it can inject dependencies and apply globally. Register a catch-all before any type-specific global filter; once a filter handles an exception, no broader filter sees it. Use `HttpAdapterHost` so Express, Fastify and the Node adapter share one implementation, and preserve `WWW-Authenticate` on `401` where the auth scheme requires it.

## 3. Envelope shape

Either follow the project's existing envelope or adopt RFC 9457 problem details; do not invent a third shape.

```json
{
  "type": "https://api.example.com/problems/validation-failed",
  "title": "Validation failed",
  "status": 422,
  "code": "VALIDATION_FAILED",
  "detail": "One or more fields are invalid.",
  "instance": "/v1/orders",
  "correlationId": "01J...",
  "errors": [{ "path": "items[0].quantity", "code": "MIN", "message": "Must be at least 1." }]
}
```

| Field | Rule |
|---|---|
| `type` | Stable absolute URI; consumers branch on it, not prose. |
| `title` | Short, stable, safe to show. |
| `status` | Must equal the HTTP status. |
| `code` | Stable machine code, additive over time; Nest 12 can carry it via `HttpException` `errorCode`. |
| `detail` | Safe human text; no SQL, stack, hostnames or internal IDs. |
| `instance` | Request path without query secrets; never the raw URL with tokens. |
| `correlationId` | Echoed from the request or generated at the edge; also logged. |
| `errors` | Field path, code and safe message; cap the count and total length. |

`cause` on `HttpException` is for logging and is not serialized. An `Error` passed as the response object is not serialized either; a nested error inside a custom response object is. Never place a raw `AxiosError`, ORM error or request object in the envelope.

## 4. Validation normalization

- `ValidationPipe` throws `BadRequestException` by default; a custom `exceptionFactory` should return the envelope with `errors[]` rather than Nest's default `{ statusCode, message, error }`.
- Standard Schema issues carry a `path` of keys or objects with a `key`; normalize both into a dotted path.
- Cap error count and message length so a large payload cannot amplify the response.
- Do not echo rejected values; a password or token in a validation message is a leak.
- Keep the same shape for parse errors from `ParseUUIDPipe`, `ParseArrayPipe`, `ParseFilePipe` and body-parser limits.
- Framework-generated `404` (unknown route) and body-parser `413` must pass through the same filter; test them explicitly.

## 5. Redaction

| Data | Response | Logs |
|---|---|---|
| Password, hash, secret, API key | Never | Never |
| Bearer token, cookie, authorization header | Never | Never; log a token id/fingerprint if needed |
| Full request body | Never | Only under an explicit, redacted, time-bounded debug policy |
| Stack trace | Never in production | Server-side with source maps and retention |
| SQL, constraint name, table/column | Never | Prefer a query id or sanitized message |
| Internal host, IP, file path | Never | Server-side only |
| Personal data | Only what the contract requires | Minimize, hash or mask; follow retention |
| Another tenant's existence | According to the 403/404 policy | Log the decision, not the other record's data |

Redaction must happen before the object reaches the logger or the response, not in a downstream dashboard. A structured logger with an allowlist of fields is safer than string replacement.

## 6. Logging and audit

- **Client errors (`4xx`):** log at `warn` or `info` with route template, status, code, principal id and correlation id. Do not log the body.
- **Server errors (`5xx`):** log at `error` with the stack, cause chain and correlation id; alert on rate and new fingerprints.
- **Security decisions:** log allow/deny for privileged actions, tenant changes, admin/export/bulk access and repeated denials. Include reason code and policy version.
- **Never:** log cookies, authorization headers, passwords, tokens, full query strings or raw bodies.
- Sample or aggregate high-volume denials to avoid log flooding while keeping the ability to detect an attack.

## 7. Transport differences

| Transport | Exception | Envelope |
|---|---|---|
| HTTP | `HttpException` subclasses | Problem details or the project envelope. |
| WebSocket | `WsException` | `{ event: 'exception', data: { code, message } }`; the client must listen. |
| Microservice | `RpcException` | Transport error payload; do not assume HTTP status semantics. |
| GraphQL | `GraphQLError` or mapped `HttpException` | Errors array with extensions; avoid leaking resolver internals. |

A single HTTP filter does not shape WebSocket or RPC errors. Write a transport-specific filter or map at the boundary, and keep the same `code` vocabulary.

## 8. Verification

- Force a validation error, a `404` from an unknown route, a thrown `NotFoundException`, a `403`, a `409` and an unhandled `TypeError`; assert status, `Content-Type`, `code` and the absence of stack/SQL/secrets.
- Send a body containing a token-like value and confirm it appears in neither response nor logs.
- Send an oversized body and a bad file type; confirm `413`/`422` use the envelope.
- Assert `correlationId` is present and matches the log entry.
- Verify the filter is global in production configuration, not only in a test module.

## Sources

- NestJS, *Exception filters* (built-in exceptions, `errorCode`, filter scope, catch-all order, adapters) — https://docs.nestjs.com/exception-filters — accessed 2026-12-07.
- NestJS, *Validation* (default error body and `exceptionFactory`) — https://docs.nestjs.com/application/validation — accessed 2026-12-07.
- RFC 9457, *Problem Details for HTTP APIs*, July 2023 — https://www.rfc-editor.org/rfc/rfc9457.html — accessed 2026-12-07.
- OWASP, *Error Handling Cheat Sheet*; *Logging Cheat Sheet* — accessed 2026-12-07.
- OWASP, *ASVS 5.0.0*, published 2025-05-30 — accessed 2026-12-07.
