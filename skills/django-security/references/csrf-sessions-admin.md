# CSRF, admin exposure, uploads and middleware order

Load this when a decision involves cross-site requests, the admin surface, user files, or the order of middleware.

## CSRF mechanics

- `CsrfViewMiddleware` validates the token on unsafe methods (POST, PUT, PATCH, DELETE) for cookie-authenticated requests.
- Template forms: `{% csrf_token %}`. AJAX: send the `X-CSRFToken` header (header name from `CSRF_HEADER_NAME`, default `HTTP_X_CSRFTOKEN`) or the `csrfmiddlewaretoken` form field.
- `@csrf_exempt` disables the check for that view. It is a risk decision, not a bug fix.
- `@csrf_protect` forces the check when the middleware is disabled or the view is wrapped.
- `ensure_csrf_cookie` sets the cookie when a page only has AJAX.
- `CSRF_TRUSTED_ORIGINS` must include scheme and host, for example `https://app.example.com`; it is not a wildcard trust list.
- `CSRF_COOKIE_SECURE` under HTTPS; `CSRF_COOKIE_HTTPONLY` only if JavaScript does not read the cookie.
- `CSRF_FAILURE_VIEW` can render a useful 403 without leaking the expected token.

Decision table for a non-browser client:

| Client | Safe option |
|---|---|
| Mobile app with a user session | Token authentication (for example DRF token/JWT) on a dedicated endpoint; reject cookie auth there |
| Server-to-server | Credential/token auth with scopes, mTLS or a signed request |
| Browser SPA | Keep CSRF, send the header, and keep `SameSite` cookies |
| Webhook from a third party | Signature verification, not CSRF exemption alone |

If someone insists on `csrf_exempt` for a cookie-authenticated endpoint, require an authenticated-origin check, a custom header, and a test that a cross-site request without it fails.

## Session and cookie review

```python
# settings
SESSION_COOKIE_SECURE = True
SESSION_COOKIE_HTTPONLY = True
SESSION_COOKIE_SAMESITE = "Lax"
CSRF_COOKIE_SECURE = True
```

- Compare the session key before and after login and after a privilege change.
- Logout must flush the session; verify the old cookie no longer authenticates.
- Server-side session invalidation on password change is a requirement for sensitive apps; check what the engine supports.

## Admin exposure

The admin is a privileged application, not a hidden URL.

- Network restriction (VPN, IP allow-list, SSO proxy) is stronger than a custom path.
- Separate staff accounts from superusers; grant model permissions narrowly. `is_staff` only controls admin access; `is_superuser` bypasses all permission checks.
- Review `ModelAdmin.has_view_permission`, `has_change_permission`, `has_delete_permission`, `get_queryset` and `readonly_fields`.
- Register only models that need editing; every registration widens the surface.
- Admin login should use the same password policy and, ideally, a second factor. Django does not provide 2FA in core; use an upstream SSO proxy or a vetted package.
- Check `admin.site.urls` placement, `AdminSite` customization and whether the admin host is separate.
- Tests: anonymous gets the login page, non-staff gets 403/redirect, staff without the model permission gets 403, superuser succeeds.

## File uploads

- Validate extension, content type and magic bytes; size and count limits at the form and server level.
- Randomize the stored filename; keep the original as metadata only.
- Store outside the code path, in object storage or a dedicated volume.
- Serve with an explicit safe `Content-Type` and `Content-Disposition: attachment` where appropriate; never render uploads as HTML on the app origin.
- `DATA_UPLOAD_MAX_MEMORY_SIZE`, `FILE_UPLOAD_MAX_MEMORY_SIZE`, `DATA_UPLOAD_MAX_NUMBER_FILES` and storage quotas bound abuse. The defaults are not a security policy.
- Image processing should re-encode rather than trust the file; parsers have their own vulnerabilities.

## Middleware order

A conventional order:

```python
MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.auth.middleware.LoginRequiredMiddleware",  # 5.1+
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]
```

- `SecurityMiddleware` early so headers and redirects apply to everything.
- `SessionMiddleware` before `AuthenticationMiddleware`; auth reads the session.
- `CsrfViewMiddleware` before views; `LoginRequiredMiddleware` after authentication.
- Custom middleware that short-circuits a response before CSRF or auth can bypass them. Inspect the actual tuple, not the template default.
- Middleware added after `CommonMiddleware` behaves differently for redirects; test the path.

## Audit commands

```bash
rg -n "csrf_exempt|csrf_protect|ensure_csrf_cookie" .
rg -n "admin\.site|AdminSite|register\(" .
rg -n "FileField|ImageField|UploadedFile|request\.FILES" .
python manage.py check --deploy
```

Inspect each hit in context; a count is not a finding.
