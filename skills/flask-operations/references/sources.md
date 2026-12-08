# Sources and version notes

## When to load this reference

Load when an operations claim depends on a version or date, or when recording what was reviewed for a deployment decision.

## Review register

| Source | Version / date | Used for | Status |
|---|---|---|---|
| Flask, *Deploying to Production* | 3.1.x docs | Dev server not production; WSGI servers; reverse proxy | Opened 2026-12-08 |
| Flask, *Proxy Fix* | 3.1.x docs | `ProxyFix` hop counts | Opened 2026-12-08 |
| Flask, *Configuration Handling* | 3.1.x docs | `TRUSTED_HOSTS`, debug, env loading | Opened 2026-12-08 |
| Flask, *CLI* | 3.1.x docs | `--app`, `--debug`, commands | Opened 2026-12-08 |
| Flask, *Changes* | 3.1.3, 2026-02-18 | Current release | Opened 2026-12-08 |
| Werkzeug, *Changes* | 3.1.9, 2026-09-27 | Current release; dev server/debugger behavior | Opened 2026-12-08 |
| Gunicorn changelog / PyPI | 27.0.1, 2026-11-12 | Current release; Python >=3.10; 27.0.0 Transfer-Encoding change | Opened 2026-12-08 |
| Waitress, PyPI | 3.0.2, 2024-11-16 | Current release; trusted-proxy header filtering | Opened 2026-12-08 |
| Alembic, PyPI/docs | 1.20.1 | Migration tool version | Opened 2026-12-08 |
| Python.org, *Downloads* | 3.15.2, 2026-10-25 | Current interpreter | Opened 2026-12-08 |

## Version-dependent behavior

- **Python floor.** Gunicorn 27.x requires Python >=3.10; Flask 3.1.3, Werkzeug 3.1.9 and Waitress 3.0.2 support 3.9+. A project on 3.9 cannot use Gunicorn 27 without an interpreter move.
- **Gunicorn 27.0.0** made a breaking change: a request whose `Transfer-Encoding` does not end in `chunked` is rejected with 400.
- **Waitress 3.0.2** updates trusted proxy headers so untrusted values are dropped before the app sees them.
- **Flask 3.x** has no `FLASK_ENV`; debug is `--debug`. Werkzeug's development server is never a production server.
- **Proxy handling** depends on Werkzeug's `ProxyFix` and Flask's `TRUSTED_HOSTS` (3.1+); verify both against installed versions.

## Claim-to-source map

| Claim | Source |
|---|---|
| The development server must not be used in production | Flask, *Deploying to Production* |
| `ProxyFix` wraps `app.wsgi_app` and trusts counted hops | Flask, *Proxy Fix* |
| `TRUSTED_HOSTS` rejects an invalid Host with 400 | Flask, *Configuration Handling* |
| `--debug` enables debugger and reloader; `FLASK_ENV` is gone | Flask, *CLI*; *Changes* |
| Gunicorn 27.0.1 is current and requires Python >=3.10 | Gunicorn changelog / PyPI |
| Gunicorn 27.0.0 rejects non-chunked Transfer-Encoding | Gunicorn changelog |
| Waitress 3.0.2 filters untrusted proxy headers | Waitress PyPI |
| Python 3.15.2 is the latest stable | Python.org |

## Recording new evidence

Record the page title, version or release date, section, URL and access date. Prefer official Flask, Werkzeug, Gunicorn, Waitress, Alembic and Python sources. A search summary or blog is a lead, not primary evidence. Never invent a version, default or benchmark.
