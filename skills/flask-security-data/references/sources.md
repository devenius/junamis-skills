# Sources and version notes

## When to load this reference

Load when a security/data claim depends on a version or date, or when recording what was reviewed.

## Review register

| Source | Version / date | Used for | Status |
|---|---|---|---|
| Flask, *Configuration Handling* | 3.1.x docs | Session cookie flags, `SECRET_KEY`, `MAX_FORM_*` | Opened 2026-12-08 |
| Flask, *Quickstart* | 3.1.x docs | Sessions are signed cookies; uploads; context locals | Opened 2026-12-08 |
| Flask, *Security Considerations* | 3.1.x docs | XSS, CSRF, headers, Host validation, resources | Opened 2026-12-08 |
| Flask, *Changes* | 3.1.3, 2026-02-18 | Session fix GHSA-68rp-wp8r-4726 | Opened 2026-12-08 |
| Flask, *Changes* | 3.1.0, 2024-11-13 | `SESSION_COOKIE_PARTITIONED`, `SECRET_KEY_FALLBACKS`, `MAX_FORM_*` | Opened 2026-12-08 |
| Werkzeug, *Changes* | 3.1.9, 2026-09-27 | Current release | Opened 2026-12-08 |
| Werkzeug, *Changes* | 3.1.0, 2024-10-31 | 500 kB default form memory limit | Opened 2026-12-08 |
| Flask-WTF, PyPI | 1.3.0 (Python >=3.10) | CSRF and forms | Opened 2026-12-08 |
| Flask-Login, PyPI | 0.6.3 | Login/session protection | Opened 2026-12-08 |
| Flask-SQLAlchemy, PyPI | 3.1.1 | Session scope | Opened 2026-12-08 |
| Flask-Migrate, PyPI | 4.1.0 | Alembic integration | Opened 2026-12-08 |
| Alembic, PyPI/docs | 1.20.1 | Migration mechanics | Opened 2026-12-08 |
| Python.org, *Downloads* | 3.15.3, 2026-12-08 | Current interpreter | Opened 2026-12-08 |

## Version-dependent behavior

- **Flask 3.1.3** fixed a session-access issue (GHSA-68rp-wp8r-4726); older 3.x should be upgraded.
- **Flask 3.1** added `SESSION_COOKIE_PARTITIONED`, `SECRET_KEY_FALLBACKS`, `MAX_FORM_MEMORY_SIZE` and `MAX_FORM_PARTS`; a project on 2.x/3.0 lacks them.
- **Werkzeug 3.1** raised the default non-file multipart field limit to 500 kB.
- **Flask-WTF 1.3.0** requires Python >=3.10; a Python 3.9 project cannot use it and must pin an older release or upgrade.
- **Flask-SQLAlchemy 3.1** scopes the session to the app context; 2.x behavior differs and old teardown advice may not apply.
- **Flask-Migrate 4.x / Alembic 1.20** command surface; verify `flask db` subcommands against the installed versions.

## Claim-to-source map

| Claim | Source |
|---|---|
| The default session is a signed, readable cookie | Flask, *Quickstart* (Sessions) |
| `SESSION_COOKIE_SECURE` defaults to False, `HTTPONLY` to True, `SAMESITE` to None | Flask, *Configuration Handling* |
| `SESSION_COOKIE_PARTITIONED` implies `Secure` | Flask, *Configuration Handling* |
| Flask does not provide CSRF protection itself | Flask, *Security Considerations* |
| `MAX_FORM_MEMORY_SIZE` default 500 kB, `MAX_FORM_PARTS` 1000 | Flask, *Configuration Handling* |
| Werkzeug 3.1 raised the form memory default to 500 kB | Werkzeug, *Changes* |
| Flask 3.1.3 fixed a session issue | Flask, *Changes* |
| Extension versions current on 2026-12-08 | PyPI pages listed above |

## Recording new evidence

Record the page title, version selector or release date, section, URL and access date. Prefer official Flask, Werkzeug, Flask-WTF, Flask-Login, Flask-SQLAlchemy and Alembic sources. A search summary or blog is a lead, not primary evidence. Never invent a default, a version or an API name.
