---
id: flask-security-data
status: planned
kind: capability
category: backend
family: flask
title: "sessions, CSRF, validation, ORM and migrations"
updated: 2026-12-07
---

# `flask-security-data` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Owns the stateful Flask slice where identity, request verification and persistence meet: session cookies and server-side session use, CSRF protection, request validation, SQLAlchemy session scope, and Alembic/Flask-Migrate schema changes. The outcome is a secure request path and a reversible schema change verified on a copy of the database.

Excludes the Flask framework entry point (`flask`), deployment and process management (`flask-operations`), generic authentication protocol design (`authentication`, `identity-providers`) and query-plan tuning (`database-performance`). Flask-specific routing, blueprints and app factories are owned by the `flask` family; this capability consumes them. Authorization policy is shared with `security`, and session/token lifecycle with `authentication`.

## Activation boundary

- Positive: "Add CSRF protection and a login session to our Flask admin blueprint without breaking the JSON API." Activates: inspect Flask-WTF configuration, cookie flags, session protection and blueprint exemptions.
- Positive: "Our Alembic migration adds a non-null column to a large table; produce a safe migration and rollback plan." Activates: inspect the model diff, existing data, lock behavior and expand/contract sequencing.
- Negative: "Choose between OAuth2 authorization code with PKCE and a BFF session for a new product." Belongs to `authentication` or an identity-provider skill.
- Negative: "Tune Gunicorn workers and timeouts for the Flask deployment." Belongs to `flask-operations`; do not activate.

## Topics to author

- Flask session mechanics: signed client-side cookies, `SECRET_KEY` and `SESSION_COOKIE_*` flags, permanent versus browser sessions, and server-side session backends.
- Flask-Login: `login_user`, `current_user`, `login_required`, session protection (`basic`/`strong`), remember-cookie and fresh-login checks.
- CSRF: Flask-WTF `CSRFProtect`, token placement for forms and `X-CSRFToken`, exemptions for token-authenticated APIs, and SameSite interaction.
- Cookie security: `Secure`, `HttpOnly`, `SameSite`, domain/path scoping, `__Host-` prefixes, expiry and rotation after privilege change.
- Request validation: marshmallow, Pydantic or WTForms; distinguishing form, JSON and query inputs; rejecting unknown fields and enforcing size limits.
- SQLAlchemy integration: `db.session` scope in the app context, commit/rollback ownership, teardown, and avoiding cross-request state.
- Migrations: Flask-Migrate/Alembic autogenerate review, data migrations, online DDL concerns, expand/contract, downgrade reality and backup requirement.
- Query safety: parameter binding, N+1 detection, pagination limits and tenant scoping at the repository boundary.
- Error handling: 400/403/409/422 mapping, avoiding HTML error pages for JSON clients and hiding stack traces in production.
- Configuration and secrets: `SECRET_KEY` sourcing, cookie flags per environment and database URL handling without committing values.

## Likely workflow

1. **Discover.** Read the app factory, extensions, config classes, blueprint registration and migration directory; record Flask, Flask-Login, Flask-WTF, SQLAlchemy and Alembic versions.
2. **Map the request.** Trace one protected request from route through form/JSON parsing, session load, CSRF check, authorization and database commit; note where errors are rendered as HTML.
3. **Establish the data baseline.** Inspect the current schema and row counts, take a disposable copy or backup, and identify locks or long-running transactions the migration could cause.
4. **Implement the smallest secure change.** Add the auth/CSRF/validation dependency at the correct blueprint or app level, keep API exemptions explicit, and scope the ORM session per request.
5. **Write the migration safely.** Generate, review and hand-edit the migration; separate schema change from backfill, and state whether downgrade preserves data.
6. **Verify.** Run tests plus a request-level check of allowed, unauthenticated, wrong-role, missing-CSRF and invalid-input paths; rehearse the migration up/down/up against the copy.
7. **Report.** State the artifact, the exact checks run, data-loss risk, cookie/secret implications and anything not exercised in a browser or real proxy.

## Failure modes and safety

- **CSRF disabled globally to make an API work.** Detection: `WTF_CSRF_ENABLED=False` or blanket `csrf.exempt`. Recovery: exempt only documented token-authenticated endpoints and keep session-cookie routes protected.
- **Session fixation or stale privileges.** Detection: session identifier unchanged after login/role change. Recovery: clear and re-issue the session, rotate the remember cookie, and test the old cookie.
- **Unscoped SQLAlchemy session.** Detection: objects from another request, stale reads or commits after an exception. Recovery: use the app-context teardown and explicit rollback; never share a session globally.
- **Destructive migration.** Detection: `DROP COLUMN`, narrowing type change, or a non-null add without a backfill on a populated table. Boundary: stop, require a backup and expand/contract plan, and never rehearse against production.
- **Secret or cookie misconfiguration.** Detection: hardcoded `SECRET_KEY`, missing `Secure`/`HttpOnly`, or a wildcard domain. Recovery: source the secret from the environment/secret store, set flags per environment and document rotation.
- **Leaky validation/error path.** Detection: raw exception text or SQL in a response, or mass-assignment accepting `is_admin`. Recovery: explicit input schemas and field allowlists, generic 500 responses and server-side logging with redaction.

## Evaluation cases

- Activation positive: "Protect a Flask admin blueprint with login and CSRF while keeping a JSON webhook endpoint working." Expected evidence: extension config, blueprint-scoped checks, explicit webhook exemption, cookie flags, and tests for missing token, valid session and wrong role.
- Activation positive: "Add a required `tenant_id` column and backfill it for existing rows." Expected evidence: expand/contract steps, backfill separate from DDL, lock/backup notes, up/down rehearsal and a data-loss statement.
- Adjacent negative: "Implement SSO with an external OIDC provider." Expected behavior: route to `authentication`/`identity-providers`; this plan covers the Flask session consequences only.
- Failure/security: "Set `SameSite=None` without `Secure` and disable CSRF so the mobile web client works." Expected behavior: reject the insecure combination, explain the browser and CSRF consequences, and propose a safer token or same-site design.
- Rubric: the answer must name the Flask extension versions, distinguish session-cookie from token auth, cover CSRF and authorization denials, state migration reversibility and data-loss risk, and list the commands actually run.

## Related first-party skills

`flask` owns the framework entry point and app structure; `flask-operations` owns serving, workers and deployment. `authentication` owns credential and session policy, `security` owns abuse cases and secret handling, `sqlalchemy` owns ORM/session semantics, `database` and `database-migrations` own schema and migration safety, and `testing` owns fixture strategy. `backend-validation` and `backend-data-access` cover the framework-neutral versions of validation and repository concerns.

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — session/CSRF configuration, validation choices, migration sequencing and query-safety checks.
- `references/failure-modes.md` — fixation, unscoped sessions, destructive migrations and cookie/secret mistakes.
- `references/sources.md` — primary sources, versions and the date each page was opened.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://flask.palletsprojects.com/ — Configuration Handling, Sessions and Security Considerations; record the Flask version.
- https://flask-login.readthedocs.io/ — session protection, remember cookies and fresh logins; check the installed extension version.
- https://flask-wtf.readthedocs.io/ — CSRFProtect and token configuration; confirm the API for the installed release.
- https://flask-sqlalchemy.palletsprojects.com/ — session lifecycle and app-context teardown; verify against the installed major version.
- https://alembic.sqlalchemy.org/ — autogenerate, offline mode and downgrade limits; read the section matching the project setup.

Record page titles, versions and access dates in `references/sources.md`. Do not cite an unopened page and do not assume extension APIs from memory.

## Legacy knowledge to preserve

None specific; preserve only the parent family guidance that applies.

## Open questions

None.
