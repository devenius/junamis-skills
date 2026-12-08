---
name: flask-security-data
description: "Use for the stateful Flask request path where identity, verification and persistence meet: session cookies and server-side sessions, CSRF protection, request validation, SQLAlchemy session scope and commit/rollback ownership, authentication and authorization boundaries, safe file uploads, and Alembic/Flask-Migrate schema changes. Part of the Flask family; it does not cover deployment, app composition or generic auth protocol design."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: flask
  category: backend
  kind: capability
---

# Flask security and data

## Purpose and activation

This skill owns the Flask-specific slice where a request becomes trusted and durable: loading the session, checking CSRF, authenticating, authorizing, validating input, committing in a correctly scoped SQLAlchemy session, storing an upload and migrating the schema. It also owns the failure modes that turn those steps into a vulnerability or data loss.

The outcome is a secure request path and a reversible schema change, both verified: allowed, unauthenticated, wrong-role, missing-CSRF and invalid-input paths exercised; and a migration rehearsed up/down/up on a copy of the data.

Activate when:

- adding CSRF and a login session to a Flask area without breaking a JSON API or webhook;
- cookie flags, session protection, remember cookies or session rotation after login are the task;
- validating JSON/form/query input and rejecting unknown fields or oversized bodies;
- SQLAlchemy session scope, commit/rollback ownership or teardown is wrong;
- an Alembic/Flask-Migrate migration is non-trivial, destructive or needs a backfill;
- file uploads or secret handling touch the request path.

Version anchor, verified on 2026-12-08: Flask 3.1.3 (2026-02-18) and Werkzeug 3.1.9 (2026-09-27) require Python `>=3.9`. Current extensions checked that day: Flask-WTF 1.3.0 (Python >=3.10), Flask-Login 0.6.3, Flask-SQLAlchemy 3.1.1, Flask-Migrate 4.1.0, Alembic 1.20.1. Discover the project's installed versions before relying on an API.

## When not to use

- **Credential/token protocol, OAuth/OIDC or identity-provider choice**: use `authentication`, `authentication-oauth-oidc` or `authentication-credentials`; this skill covers Flask's session consequences.
- **Authorization policy design independent of Flask**: use `authentication-authorization` or `security`.
- **ORM model and query design, N+1 tuning, schema modeling**: use `sqlalchemy`, `sqlalchemy-models`, `database-modeling` or `database-performance`.
- **Migration tooling in the abstract**: use `database-migrations` or `sqlalchemy-migrations`; this skill owns running it in Flask.
- **Serving, workers, proxy, logging or deploy-time migration timing**: use `flask-operations`.
- **Factory/blueprint/context errors**: use `flask-architecture`.
- **Secret storage infrastructure**: use `security-secrets`.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Versions | Flask, Werkzeug, Flask-Login, Flask-WTF/WTForms, Flask-SQLAlchemy, SQLAlchemy, Flask-Migrate, Alembic, Python |
| App wiring | Factory, extensions, blueprint registration, config classes, `SECRET_KEY` source |
| Session | Client-side cookie or server-side backend; `SESSION_COOKIE_*`; `PERMANENT_SESSION_LIFETIME`; rotation after login |
| Auth | Flask-Login setup, `login_user`, `current_user`, `login_required`, session protection, remember cookie, role checks |
| CSRF | `CSRFProtect` enabled? exemptions? form token and `X-CSRFToken` header? API/webhook policy? |
| Validation | Library (WTForms, marshmallow, Pydantic), per-route schemas, unknown-field policy, size limits |
| Data | `db.session` scope, teardown, commit/rollback sites, transaction boundaries, tenancy filters |
| Migrations | `migrations/` directory, current revision, pending autogenerate diff, destructive operations |
| Uploads | Route, storage location, size limit, filename handling, content-type checks, serving path |
| Acceptance | Request-level test matrix, migration rehearsal with row counts, cookie/header assertions |

```bash
python -m flask --version
pip list | rg -i "flask|sqlalchemy|alembic|wtforms|marshmallow|pydantic"
rg -n "SECRET_KEY|SESSION_COOKIE|CSRFProtect|csrf\.exempt|login_required|current_user|db\.session|commit\(|rollback\(|request\.files|secure_filename" .
flask --app <module> db current
flask --app <module> db heads
```

Stop and report when the installed extension versions, the migration target or the production data shape cannot be established where the advice depends on it.

## Workflow

1. **Discover.** Read the factory, extensions, config, blueprint registration and migration directory; record all versions.
2. **Map one protected request.** Trace route → body parsing → session load → CSRF → authentication → authorization → validation → DB work → commit → response. Note where an error becomes HTML.
3. **Establish the data baseline.** Inspect schema and row counts; take a disposable copy or backup; identify locks or long transactions the migration could cause.
4. **Make the smallest secure change.** Put auth/CSRF/validation at the right blueprint or app level; keep API exemptions explicit and documented; scope the ORM session per request.
5. **Write the migration safely.** Generate, review, hand-edit; separate DDL from backfill; state whether downgrade preserves data.
6. **Verify.** Run tests plus the request matrix and rehearse the migration up/down/up against the copy.
7. **Report.** State the artifact, exact checks run, data-loss risk, cookie/secret implications, and what was not exercised in a real browser or proxy.

### Request-path matrix

| Path | Expect | Assert |
|---|---|---|
| Valid session, valid CSRF, right role | Success | Status, body, DB effect |
| No session | Redirect or 401 | `Location` or JSON error, no data change |
| Session, wrong role | 403 | No data change |
| Session, missing/invalid CSRF | 400 | Error shape, no data change |
| Token-authenticated API (exempt) | Success only with a valid token | An invalid token is rejected |
| Invalid/oversized/unknown-field input | 400/413/422 | Explicit error, no partial write |
| Upload with hostile name/type | Rejected or safely stored | Stored path is not attacker-controlled |

## Correctness, security and operations

**Sessions.** Flask's default session is a signed client-side cookie: it is integrity-protected, not encrypted, and readable by the client. `SECRET_KEY` must be stable, secret and rotated with `SECRET_KEY_FALLBACKS` (3.1+). Defaults: `SESSION_COOKIE_HTTPONLY=True`, `SESSION_COOKIE_SECURE=False`, `SESSION_COOKIE_SAMESITE=None`, `PERMANENT_SESSION_LIFETIME` 31 days. Set `Secure=True` on HTTPS, `SameSite=Lax` (or `Strict`), and a `__Host-` prefixed name where appropriate. Call `session.clear()` and re-issue on login or privilege change to prevent fixation; rotate the remember cookie too.

**CSRF.** Use Flask-WTF `CSRFProtect`; send the token in forms and in `X-CSRFToken` for fetch/XHR. Do not disable it globally for an API: exempt only endpoints that are authenticated by a non-cookie token (and verify that token). `SameSite` reduces but does not replace CSRF protection. `SameSite=None` requires `Secure` and widens exposure.

**Authentication and authorization.** Flask-Login's `login_required` authenticates; it does not authorize. Check object ownership and role on every object access, ideally in a service or policy function, not in templates. `current_user.is_authenticated` is not a role check. Use `login_manager.session_protection` (`basic`/`strong`) and fresh-login checks for sensitive actions.

**SQLAlchemy.** `db.session` is scoped to the Flask app context. One request gets one session; do not share it across threads or requests. Decide who commits (view, service or unit-of-work) and roll back on every exception; register `db.session.remove()` on `teardown_appcontext`. After `commit`, objects expire and reload; use `expire_on_commit=False` only deliberately. Keep tenant filters at the repository boundary, not in templates.

**Validation.** Parse, then validate, then use. Reject unknown fields for security-sensitive payloads, enforce types and bounds, and set `MAX_CONTENT_LENGTH`, `MAX_FORM_MEMORY_SIZE` and `MAX_FORM_PARTS`. Distinguish form, JSON and query input. Return 400 for malformed, 422 for semantically invalid, 409 for conflicts.

**Uploads.** Never trust `filename` or `Content-Type`. Limit size, allow-list extensions and verify content, store outside the web root with a generated name, and serve with `Content-Disposition: attachment` and `X-Content-Type-Options: nosniff`. `secure_filename` is a sanitizer, not an authorization.

**Migrations.** Autogenerate is a draft: review for missed indexes, server defaults, type changes and dropped columns. Use expand/contract for a non-null column: add nullable → backfill in batches → set not-null → switch reads → drop old in a later release. Always take a backup; test `downgrade` and know whether it loses data.

**Secrets.** Source `SECRET_KEY`, database URLs and API keys from the environment or a secret store. Never log cookies, authorization headers, tokens or full request bodies. Redact tracebacks sent to clients.

**Version-dependent advice.** Flask 3.1 added `SESSION_COOKIE_PARTITIONED`, `SECRET_KEY_FALLBACKS`, `MAX_FORM_MEMORY_SIZE` and `MAX_FORM_PARTS`; Flask 3.1.3 fixed a session-access issue (GHSA-68rp-wp8r-4726). Werkzeug 3.1 raised the default non-file form field limit to 500 kB. Flask-WTF 1.3.0 requires Python >=3.10. Confirm each against the installed versions.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| CSRF disabled globally | `WTF_CSRF_ENABLED=False` or blanket `csrf.exempt` | Exempt only documented token-authenticated endpoints; keep cookie routes protected |
| Session fixation / stale privileges | Session id unchanged after login or role change | `session.clear()`, re-issue, rotate remember cookie, test the old cookie |
| Unscoped SQLAlchemy session | Objects from another request, stale reads, commit after exception | Per-request scope, teardown `remove`, explicit rollback |
| Destructive migration | `DROP COLUMN`, narrowing type, non-null add without backfill | Stop, require backup, expand/contract, rehearse on a copy |
| Secret/cookie misconfiguration | Hard-coded `SECRET_KEY`, missing `Secure`/`HttpOnly`, wildcard domain | Secret store, per-env flags, documented rotation |
| Leaky validation/error path | Raw exception text or SQL in a response; mass assignment sets `is_admin` | Explicit schemas, field allowlists, generic 500s, server-side logging |
| Unsafe upload | Client filename used as path; HTML served inline | Generated name, allow-list, storage outside web root, attachment disposition |
| Missing authorization | Any logged-in user reads another tenant's object | Object-level policy check at the repository/service boundary |

The detailed catalogue is in [failure modes](references/failure-modes.md).

## Verification and completion criteria

```bash
pytest -q
flask --app <module> db current
flask --app <module> db upgrade --sql > /tmp/up.sql   # inspect
flask --app <module> db downgrade --sql <rev>:<prev>  # inspect
```

Add task-specific evidence:

- the request matrix above, run through the test client, including cookie flag assertions (`Set-Cookie` contains `Secure`, `HttpOnly`, `SameSite`);
- a test that a missing CSRF token leaves the database unchanged;
- a test that a different tenant or role gets 403/404 without leaking existence;
- a migration rehearsal up/down/up on a copy with row counts before and after;
- a check that no secret or token appears in logs or error responses.

Complete when versions are recorded, the request path and session/CSRF/authorization ownership are explicit, the migration is rehearsed and its downgrade reality stated, and every unrun check (real browser, real proxy, production data) is labeled residual risk.

## Related first-party skills

- `flask` and `flask-architecture` for the app structure this capability plugs into; `flask-operations` for deploy-time migration execution and serving.
- `authentication`, `authentication-sessions`, `authentication-authorization`, `authentication-credentials`, `authentication-oauth-oidc` for identity and policy.
- `security`, `security-web-security`, `security-secrets`, `security-auditing` for abuse cases, secret lifecycle and review.
- `sqlalchemy`, `sqlalchemy-models`, `sqlalchemy-migrations`, `database`, `database-migrations`, `database-transactions` for persistence semantics.
- `backend-validation`, `backend-data-access`, `backend-http-api` for framework-neutral patterns.
- `testing`, `testing-integration`, `testing-test-data` for harness and fixtures.
- `python`, `python-language` for language mechanics.

## External recommendations

None. This skill relies on official Flask, Werkzeug, Flask-WTF, Flask-Login, Flask-SQLAlchemy and Alembic documentation plus the first-party skills above. No external skill is installed, bundled or required. First-party fallback: this skill and its references.

## Sources

- Flask, *Configuration Handling* (session cookie flags, `SECRET_KEY`, `MAX_FORM_*`). https://flask.palletsprojects.com/en/stable/config/ — accessed 2026-12-08.
- Flask, *Sessions* and *Security Considerations* (signed cookie, headers, CSRF, Host validation). https://flask.palletsprojects.com/en/stable/quickstart/ and https://flask.palletsprojects.com/en/stable/web-security/ — accessed 2026-12-08.
- Flask, *Changes* (3.1.3, 2026-02-18, GHSA-68rp-wp8r-4726; 3.1.0 additions). https://flask.palletsprojects.com/en/stable/changes/ — accessed 2026-12-08.
- Werkzeug, *Changes* (3.1.9, 2026-09-27; 3.1.0 form memory limit). https://werkzeug.palletsprojects.com/en/stable/changes/ — accessed 2026-12-08.
- Flask-WTF, PyPI (1.3.0, Python >=3.10). https://pypi.org/project/Flask-WTF/ and https://flask-wtf.readthedocs.io/ — accessed 2026-12-08.
- Flask-Login, PyPI (0.6.3). https://pypi.org/project/Flask-Login/ and https://flask-login.readthedocs.io/ — accessed 2026-12-08.
- Flask-SQLAlchemy, PyPI (3.1.1). https://pypi.org/project/Flask-SQLAlchemy/ and https://flask-sqlalchemy.palletsprojects.com/ — accessed 2026-12-08.
- Flask-Migrate, PyPI (4.1.0) and Alembic, PyPI (1.20.1). https://pypi.org/project/Flask-Migrate/ and https://alembic.sqlalchemy.org/ — accessed 2026-12-08.
- Python.org, *Downloads* (3.15.2, 2026-10-25). https://www.python.org/downloads/ — accessed 2026-12-08.

The dated register is [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Sessions and CSRF](references/sessions-and-csrf.md) | Configuring cookies, login/session protection, CSRF tokens and exemptions |
| [SQLAlchemy and migrations](references/sqlalchemy-and-migrations.md) | Session scope, commit ownership, and safe Alembic changes |
| [Validation and uploads](references/validation-and-uploads.md) | Choosing a validator, rejecting unknown fields, and handling file uploads safely |
| [Failure modes](references/failure-modes.md) | A security/data symptom needs a cause and recovery path |
| [Sources](references/sources.md) | Confirming the version or page behind a claim |
