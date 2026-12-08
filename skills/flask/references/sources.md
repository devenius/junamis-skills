# Sources and version notes

## When to load this reference

Load when a Flask claim depends on a version or date, when recording what was reviewed, or when a project's installed versions differ from the anchors. Do not cite a page that was not opened; record the access date and the version selector actually used.

## Review register

| Source | Version / date | Used for | Status |
|---|---|---|---|
| Flask, *Changes* | 3.1.3, 2026-02-18 | Current release; session security fix | Opened 2026-12-08 |
| Flask, *Changes* | 3.1.0, 2024-11-13 | Python 3.8 dropped; `TRUSTED_HOSTS`, `SECRET_KEY_FALLBACKS`, `SESSION_COOKIE_PARTITIONED`, `MAX_FORM_*`; Werkzeug >=3.1 | Opened 2026-12-08 |
| Flask, *Changes* | 3.0.0, 2023-09-30 | Deprecated code removed; Werkzeug >=3.0 required | Opened 2026-12-08 |
| Flask, *Changes* | 2.3.0, 2023-04-25 | `FLASK_ENV`, `ENV`, `before_first_request`, JSON encoder config removed | Opened 2026-12-08 |
| Flask, *Changes* | 2.2.0, 2022-08-01 | Contextvars contexts; `--app` CLI; `from_prefixed_env` | Opened 2026-12-08 |
| Flask, *Changes* | 3.2.0 (unreleased) | Will drop Python 3.9/3.10; do not pin to it | Opened 2026-12-08 |
| Flask, *Installation* | 3.1.x docs | Python >=3.9; dependency roles (Werkzeug, Jinja, ItsDangerous, Click, Blinker) | Opened 2026-12-08 |
| Flask, *Quickstart* | 3.1.x docs | Routing, converters, trailing slash, responses, sessions, context locals | Opened 2026-12-08 |
| Flask, *Application Factories* | 3.1.x docs | Factory shape; extensions unbound then `init_app` | Opened 2026-12-08 |
| Flask, *Blueprints* | 3.1.x docs | Prefixes, nesting, template/static resolution, blueprint error-handler limits | Opened 2026-12-08 |
| Flask, *Application Context* / *Request Context* | 3.1.x docs | Context lifetime, `g`, teardown order, proxies | Opened 2026-12-08 |
| Flask, *Configuration Handling* | 3.1.x docs | Built-in config, `from_prefixed_env`, instance folder, best practices | Opened 2026-12-08 |
| Flask, *Handling Application Errors* | 3.1.x docs | Handler lookup, `HTTPException`, blueprint caveat, JSON errors | Opened 2026-12-08 |
| Flask, *Security Considerations* | 3.1.x docs | Resource limits, XSS, CSRF, headers, `TRUSTED_HOSTS` | Opened 2026-12-08 |
| Flask, *Testing* | 3.1.x docs | Fixtures, test client, session access, CLI runner, contexts | Opened 2026-12-08 |
| Flask, *Using async and await* | 3.1.x docs | `flask[async]`, one worker per request, background-task limits | Opened 2026-12-08 |
| Flask, *CLI* | 3.1.x docs | `--app`, `--debug`, dotenv, custom commands | Opened 2026-12-08 |
| Flask, *Deploying to Production* | 3.1.x docs | Development server is not for production; WSGI servers | Opened 2026-12-08 |
| Werkzeug, *Changes* | 3.1.9, 2026-09-27 | Current release | Opened 2026-12-08 |
| Werkzeug, *Changes* | 3.1.0, 2024-10-31 | Python 3.8 dropped; 500 kB default form memory limit | Opened 2026-12-08 |
| Werkzeug, *Changes* | 3.0.0, 2023-09-30 | Deprecated code removed; scrypt password hashing default | Opened 2026-12-08 |
| Python.org, *Downloads* | 3.15.3, 2026-12-08 | Current Python; 3.10 end of life 2026-10-01 | Opened 2026-12-08 |
| PyPI JSON API | checked 2026-12-08 | Flask 3.1.3 and Werkzeug 3.1.9 `requires_python >=3.9` | Opened 2026-12-08 |

## Version-dependent behavior

- **Python floor.** Flask 3.1.3 and Werkzeug 3.1.9 declare `>=3.9`. Flask 3.2.0 (unreleased) will drop 3.9 and 3.10; Python 3.10 is already end-of-life.
- **Flask 2 versus 3.** Flask 2.3 removed `FLASK_ENV`, `ENV`, `app.env`, `before_first_request`, `json_encoder`/`json_decoder` and the old JSON config keys. Flask 3.0 removed the rest of the deprecated API and requires Werkzeug 3.0. Advice written for Flask 2 (`FLASK_ENV=development`, `@app.before_first_request`) will not run on 3.x.
- **Werkzeug coupling.** Flask 3.1 requires Werkzeug >=3.1. The development server, debugger, routing and test client are Werkzeug's, so pin and upgrade them together. Werkzeug 3.1 raised the default non-file form field limit to 500 kB and dropped Python 3.8.
- **Contexts.** Since Flask 2.2 contexts use `contextvars`. `_app_ctx_stack`/`_request_ctx_stack` are gone; store extension data on `g` or use `LocalProxy`.
- **Config additions.** `TRUSTED_HOSTS`, `SECRET_KEY_FALLBACKS`, `SESSION_COOKIE_PARTITIONED`, `MAX_FORM_MEMORY_SIZE` and `MAX_FORM_PARTS` exist only in Flask 3.1+.
- **Async views.** Supported since 2.0 with `flask[async]`; each request still occupies one worker. Do not present async as a throughput fix.

## Claim-to-source map

| Claim | Source |
|---|---|
| Flask 3.1.3 released 2026-02-18 | Flask, *Changes* |
| Flask and Werkzeug require Python >=3.9 | PyPI JSON API; *Installation* |
| Flask 3.2.0 unreleased and will drop 3.9/3.10 | Flask, *Changes* |
| `FLASK_ENV` and `before_first_request` removed in 2.3 | Flask, *Changes* |
| Flask 3.1 requires Werkzeug >=3.1 | Flask, *Changes* (3.1.0) |
| Extensions should be unbound and use `init_app` | Flask, *Application Factories* |
| Blueprint 404/405 handlers do not catch unmatched URLs | Flask, *Blueprints*; *Handling Application Errors* |
| Request pushes an app context and pops request then app context | Flask, *Request Context* |
| `g` is per application context, not persisted between requests | Flask, *Application Context* |
| Development server and debugger must not be used in production | Flask, *Deploying to Production*; *Quickstart* |
| Async views need `flask[async]` and still occupy a worker | Flask, *Using async and await* |

## Recording new evidence

Record the page title, the version selector or release date shown on the page, the section, the URL and the access date. Prefer the official Flask, Werkzeug, Jinja and extension sources. A search result, generated summary or blog post is a lead, not primary evidence. Do not invent a release date, a default or an API name.

If the installed version is unknown, say so and give the discovery command (`python -m flask --version`) rather than assuming the latest behavior.
