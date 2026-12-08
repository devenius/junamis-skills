# Error taxonomy, envelope and redaction

Load this when designing or repairing the centralized error handler.

## Taxonomy

| Class | Status | Client sees | Server logs |
|---|---|---|---|
| Validation / malformed input | 400 (422 if the project uses it) | Field errors, stable code | Full detail + request ID |
| Entity too large | 413 | Safe message | Limit and received size |
| Unauthenticated | 401 | `unauthorized` | Reason, no token |
| Authenticated, not allowed | 403 | `forbidden` | Principal, resource, policy |
| Not found (or hidden) | 404 | `not_found` | Resource and principal |
| Conflict | 409 | `conflict` | Domain detail |
| Rate limited | 429 | `rate_limited` + `Retry-After` | Key and window |
| Unexpected | 500 | `internal_error` | Full stack, correlation ID |
| Dependency unavailable | 502/503 | `unavailable` | Dependency and timeout |

Map by error type or an explicit `err.code`, not by string matching the message.

## Envelope

```json
{ "error": { "code": "validation_failed", "message": "Request is invalid", "requestId": "01J...", "fields": [{ "path": "limit", "code": "max" }] } }
```

Rules: stable machine code; human message; request ID; field details only for validation; no stack, SQL, file paths, internal hostnames, tokens or whether a protected resource exists beyond policy.

## Handler shape

```js
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  const status = err.status ?? err.statusCode ?? 500;
  const isServer = status >= 500;
  req.log?.error({ err, requestId: req.id }, 'request failed');
  res.status(status).json({
    error: {
      code: isServer ? 'internal_error' : (err.code ?? 'request_error'),
      message: isServer ? 'Internal server error' : (err.expose ? err.message : 'Request failed'),
      requestId: req.id,
    },
  });
});
```

`err.expose` is a convention from `http-errors`; verify the error objects your middleware produces before trusting `err.message`.

## Default handler behavior

Express's default handler writes `err.stack` outside production and the status text in production. Set `NODE_ENV=production` and still provide your own handler: the default HTML page is not your API contract. If `next(err)` is called after headers are sent, Express closes the connection.

## Redaction

- Log `authorization`, `cookie`, `set-cookie` as removed, not truncated.
- Do not log full bodies by default; allowlist fields if needed.
- Never log passwords, tokens, session IDs, API keys or PII.
- Keep the correlation ID in logs and responses; keep the stack only in logs.
