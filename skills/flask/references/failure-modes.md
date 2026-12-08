# Failure modes and recovery

## When to load this reference

Load when a Flask symptom needs a probable cause, a detection command and a safe recovery path, or when deciding whether work is blocked.

## Diagnostic table

| Symptom | Likely cause | Detect | Recover |
|---|---|---|---|
| `RuntimeError: Working outside of application context` | Code touches `current_app`, `g`, config or `db.session` outside a request/CLI context | Read the traceback's last project frame; check for extension access in a script or thread | Push `app.app_context()` at the boundary, or move the call into a view/command |
| `RuntimeError: Working outside of request context` | `request`, `session` or `flash` used in a background task or a plain function call | Traceback | Use the test client / `test_request_context`, or pass plain data instead of the proxy |
| Routes missing or duplicated | Blueprint not registered, registered twice, or endpoint name collision | `flask --app <module> routes`; inspect `app.url_map` | Give distinct blueprint names/prefixes; register once in the factory |
| Import fails or partially works | Circular import between app and blueprint, or import-time app creation | Import in a clean process; read the traceback | Move shared objects to an extensions module; import inside the factory |
| Tests use production settings | Module-level app created before test config | Print `app.config` in a test; build two apps with different config | Factory plus `init_app`; per-test app fixture |
| Session/CSRF breaks across deploys | `SECRET_KEY` regenerated or differs per worker | Compare key source/values across processes without printing the secret | Stable secret from a secret store; `SECRET_KEY_FALLBACKS` for rotation |
| Redirect/URL has wrong host or scheme | `ProxyFix` misconfigured or missing behind a proxy | Send forged `X-Forwarded-*`; compare `request.host_url` | Configure hop counts for the known proxy; set `TRUSTED_HOSTS` |
| Interactive debugger reachable | `DEBUG=True` in a deployed config | Inspect effective config and the error response | Force debug off outside development; generic 500 page; log server-side |
| 500 page in production hides the cause | No logging or correlation id | Check app/server logs for the same request | Add structured logging with a request id; keep client messages generic |
| Large uploads exhaust memory | No `MAX_CONTENT_LENGTH` / form limits; reading the stream by hand | Measure request size and memory | Set `MAX_CONTENT_LENGTH`, `MAX_FORM_MEMORY_SIZE`, `MAX_FORM_PARTS`; enforce gateway limits too |
| HTML error page returned to a JSON client | Only the default handlers exist | `curl -H 'Accept: application/json'` against a 404 | Register `HTTPException` handlers that negotiate or branch on path |

## Common mistakes

- Creating the app or binding extensions at import time to "make it importable".
- Adding a global `app` to a script instead of pushing a context.
- Storing `request`/`current_app` on a module-level object or passing it to a thread.
- Registering `before_request` handlers that return a response and silently skip views.
- Assuming a blueprint 404 handler catches unmatched URLs.
- Setting `app.debug = True` to expose validation errors to a client.
- Using the development server as the production server.
- Treating `SESSION_COOKIE_SECURE=True` as optional on an HTTPS site.

## Blocked and unverified work

Stop and report a blocker when:

- the interpreter, Flask version, app entrypoint or config source cannot be established;
- the app cannot be imported without side effects and the task depends on import safety;
- a change would require production credentials, data or traffic to verify;
- proxy topology or worker model is unknown and the advice depends on it.

Say plainly which checks were not run and what evidence would unblock them. Never claim a test, server or evaluation passed unless it was executed.
