# Settings hardening

Load this when reviewing or diffing Django settings for production.

## Resolved settings, not source files

A setting can be overridden by an environment module, an `.env` file, a deployment manifest or a runtime default. Review the **resolved** value:

```bash
export DJANGO_SETTINGS_MODULE=project.settings.production
python manage.py diffsettings --all
python manage.py shell -c "from django.conf import settings; print({k: getattr(settings, k) for k in ['DEBUG','ALLOWED_HOSTS','CSRF_TRUSTED_ORIGINS','SECURE_SSL_REDIRECT','SESSION_COOKIE_SECURE','CSRF_COOKIE_SECURE','SECURE_HSTS_SECONDS']})"
```

Never paste a real secret into a report. Print presence, length and source, not the value.

## Core settings

| Setting | Production expectation | Why |
|---|---|---|
| `DEBUG` | `False` | Tracebacks, settings and SQL leak; a truthy string is still true |
| `SECRET_KEY` | From a secret store, long, random, not committed | Signs sessions, CSRF, password reset and messages |
| `SECRET_KEY_FALLBACKS` | Previous keys only during rotation | Lets old sessions verify while rotating |
| `ALLOWED_HOSTS` | Exact hostnames, no `*` | Host-header attacks and cache poisoning |
| `CSRF_TRUSTED_ORIGINS` | Exact scheme + host for trusted origins | Needed behind a proxy or multiple domains |
| `SECURE_PROXY_SSL_HEADER` | Set only with a trusted overwriting proxy | Otherwise clients can spoof HTTPS |
| `SECURE_SSL_REDIRECT` | `True` once HTTPS is guaranteed | Avoids redirect loops when the proxy is misread |
| `SECURE_HSTS_SECONDS` | Start small, then raise; preload only when every subdomain is HTTPS | Browsers enforce it for the max-age |
| `SECURE_HSTS_INCLUDE_SUBDOMAINS` / `PRELOAD` | Only with a subdomain and preload plan | Difficult to reverse |
| `SESSION_COOKIE_SECURE` | `True` under HTTPS | Cookie must not travel in clear text |
| `SESSION_COOKIE_HTTPONLY` | `True` (default) | Blocks JavaScript access |
| `SESSION_COOKIE_SAMESITE` | `Lax` default; choose deliberately | CSRF and cross-site flows |
| `CSRF_COOKIE_SECURE` | `True` under HTTPS | Protects the CSRF cookie |
| `CSRF_COOKIE_HTTPONLY` | Usually `False` if AJAX reads it | JavaScript token handling |
| `SECURE_CONTENT_TYPE_NOSNIFF` | `True` (default since 3.0) | Stops MIME sniffing |
| `X_FRAME_OPTIONS` | `DENY` (default) or a scoped exception | Clickjacking |
| `SECURE_REFERRER_POLICY` | `same-origin` or stricter | Referrer leakage |

Defaults change across releases. Confirm the installed value instead of assuming a release blog post.

## Startup validation

Fail closed instead of falling back to a development value:

```python
import os
from django.core.exceptions import ImproperlyConfigured

DEBUG = os.environ.get("DJANGO_DEBUG", "false").lower() in {"1", "true", "yes"}

SECRET_KEY = os.environ.get("DJANGO_SECRET_KEY")
if not SECRET_KEY:
    raise ImproperlyConfigured("DJANGO_SECRET_KEY is required")

ALLOWED_HOSTS = [h for h in os.environ.get("DJANGO_ALLOWED_HOSTS", "").split(",") if h]
if not DEBUG and not ALLOWED_HOSTS:
    raise ImproperlyConfigured("DJANGO_ALLOWED_HOSTS is required when DEBUG is false")
```

- Parse booleans explicitly; `bool(os.environ.get("DEBUG"))` is always true for any non-empty string.
- Do not keep a hard-coded fallback secret in the repository.
- Separate settings modules per environment, but keep one source of truth for security defaults.

## `check --deploy`

```bash
python manage.py check --deploy
```

Read every warning rather than memorizing IDs. Typical findings cover `DEBUG`, `ALLOWED_HOSTS`, HSTS, SSL redirect, secure session/CSRF cookies, weak `SECRET_KEY`, and missing security middleware. Record the exact ID and message, the resolved value, and the decision (fixed or accepted with reason).

## Headers and CSP

- Set security headers in Django when the proxy cannot, and avoid duplicating conflicting values at both layers.
- A Content Security Policy needs an inventory of scripts, styles, images and frames. Django 6.x includes CSP middleware; older releases use a vetted package or the proxy. Start in report-only mode if the middleware supports it, collect violations, then enforce.
- Inline scripts and `unsafe-inline` defeat much of the policy's value; move to external files or nonces.

## Environment diff

Produce a table of setting → development → staging → production → test expectation, and flag every production value that matches development. This catches the classic "works in staging because staging is also insecure" drift.
