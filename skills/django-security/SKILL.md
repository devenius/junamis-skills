---
name: django-security
description: "Use for Django's security posture as deployed: SECRET_KEY and rotation, DEBUG, ALLOWED_HOSTS, CSRF mechanics and exemptions, session and cookie flags, password hashing and validators, authentication backends, permission and object-level authorization, admin exposure, file uploads, security headers and manage.py check --deploy. Activate for pre-launch reviews, hardening diffs, session fixation, open redirects, csrf_exempt risk, admin takeover and proving that anonymous or unauthorized requests fail."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: django
  category: backend
  kind: capability
---

# Django security

## Purpose and activation

Django ships secure defaults, but a deployed project is a composition of settings, middleware order, views, templates, admin registrations and proxies. This skill reviews that composition and changes it with evidence: the resolved settings per environment, the actual middleware order, the authentication and authorization paths, and tests that show a request failing before and passing after a deliberate fix.

The outcome is a prioritized security review with `check --deploy` output, concrete diffs, and negative tests proving that unauthenticated and unauthorized requests are rejected.

Activate when:

- a project is approaching a public launch or an admin is exposed;
- `DEBUG`, `SECRET_KEY`, `ALLOWED_HOSTS`, cookies, CSRF or security headers are in question;
- a view is `csrf_exempt`, a permission check was removed, or an open redirect is suspected;
- sessions survive login or privilege changes, or an admin uses a shared superuser;
- file uploads are accepted and served back;
- a security review must distinguish settings problems from application-code problems.

Version anchor, verified 2026-12-08: Django 6.1.4 is the latest release and 5.2 LTS (5.2.20) is supported. Django 6.1 supports Python 3.12–3.15; 5.2 supports 3.10–3.14. Security features differ between them (for example `LoginRequiredMiddleware` arrived in 5.1 and CSP middleware is a 6.x feature), so discover the installed version first.

## When not to use

- **Framework-agnostic threat modeling, secure design or abuse-case review**: use `security` or `security-secure-design`; this skill applies them to Django.
- **Identity protocol design (OAuth/OIDC, SAML, token formats)**: use `authentication`, `authentication-oauth-oidc` or `authentication-credentials`.
- **Session protocol semantics outside Django**: use `authentication-sessions`; this skill owns Django's session settings and rotation points.
- **ORM, migrations, transactions or indexes**: use `django-data`.
- **Serving, static files, workers or release sequencing**: use `django-deployment`; security settings overlap, so state which skill owns each change.
- **Project layout and app structure**: use `django-architecture`.
- **DRF permissions, throttling and serializer exposure**: use `django-api`; this skill owns the underlying auth and authorization model.
- **TLS certificates, load balancers or WAF rules**: use `devops`/`networking-topology`; note only the Django settings that depend on the proxy.
- **A live compromise**: use `reliability-incident-response` first.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Versions | `python -V`; `python -m django --version`; installed packages (`django`, DRF, auth backends, storage) |
| Settings module | The exact module production imports, every environment override, and the resolved values for security settings |
| Secrets | Where `SECRET_KEY` comes from, whether it is committed, `SECRET_KEY_FALLBACKS`, rotation history |
| Hosts and proxy | `DEBUG`, `ALLOWED_HOSTS`, `CSRF_TRUSTED_ORIGINS`, `SECURE_PROXY_SSL_HEADER`, forwarded-header trust |
| Middleware | The full ordered tuple, including custom middleware and any removed entries |
| Auth | `AUTHENTICATION_BACKENDS`, `AUTH_USER_MODEL`, password hashers and validators, login/logout/password-reset views |
| Sessions | `SESSION_ENGINE`, cookie flags, age, invalidation on login/logout and privilege change |
| CSRF | `CsrfViewMiddleware` present or not, every `csrf_exempt`, AJAX header handling, cookie flags |
| Authorization | `permission_required`, mixins, object-level scoping, admin registrations, staff and superuser accounts |
| Admin | URL, `AdminSite` customization, who can log in, network restriction, session protection |
| Uploads | `MEDIA_ROOT`/storage, validators, size limits, serving path |
| Checks | `python manage.py check --deploy` output, CI security scanners, existing tests for 401/403/CSRF |

```bash
python -V
python -m django --version
python manage.py check --deploy
python manage.py diffsettings
rg -n "csrf_exempt|mark_safe|permission_required|login_required|has_perm|is_superuser|AdminSite|SECRET_KEY|ALLOWED_HOSTS" .
```

If the production settings module or the auth backend cannot be established, stop and report the gap; a review against the wrong settings is worse than no review.

## Workflow

1. **Version and settings.** Record the Django version and locate the settings module the deployment actually uses. List every environment override.
2. **Run deployment checks.** Execute `check --deploy` with production settings. Quote the exact output; treat each warning as a finding with an owner.
3. **Trace auth flows.** Follow login, logout, password reset, privilege change and admin access. Verify session rotation, redirect validation and default-deny authorization.
4. **Audit exemptions and sinks.** Search for `csrf_exempt`, missing `login_required`, broad `permission_classes`, `mark_safe`, raw SQL and upload handlers; inspect each hit in context rather than by count.
5. **Test the negatives.** Use the Django test client to assert 302/403 for anonymous and unauthorized users, CSRF rejection on state-changing POSTs, and safe handling of hostile `next` values.
6. **Apply minimal diffs.** Change settings per environment and fix view or middleware code. Do not roll custom crypto or rewrite auth unless the task requires a migration with a plan.
7. **Verify and report.** Re-run checks and the focused tests, diff resolved settings, and state the remaining admin or legacy-auth risk.

## Correctness, security and operations

**Fail-closed settings.** `DEBUG` must be false in production; parse booleans explicitly because the string `"False"` is truthy. `SECRET_KEY` must come from a secret store, be long and random, and never be committed; `SECRET_KEY_FALLBACKS` (4.1+) supports rotation, but old keys must be removed after the rotation window. When `DEBUG` is false and `ALLOWED_HOSTS` is empty, requests are rejected; set real hostnames, never `["*"]` for convenience. A missing critical setting should stop startup rather than fall back to a development value.

**Transport and headers.** `SECURE_SSL_REDIRECT`, HSTS (`SECURE_HSTS_SECONDS`, `SECURE_HSTS_INCLUDE_SUBDOMAINS`, `SECURE_HSTS_PRELOAD`), secure cookies and `SECURE_CONTENT_TYPE_NOSNIFF` are only correct once HTTPS is guaranteed. HSTS preload is effectively irreversible and requires every subdomain to be HTTPS. Set `SECURE_PROXY_SSL_HEADER` only when a trusted proxy overwrites the header. `X_FRAME_OPTIONS` defaults to `DENY`; relax it per view, not globally. Add a Content Security Policy deliberately: Django 6.x provides CSP middleware (`django.middleware.csp.ContentSecurityPolicyMiddleware`); on 5.2 use a vetted third-party package or set the header at the proxy.

**CSRF.** `CsrfViewMiddleware` must stay enabled for cookie-authenticated, state-changing views. `csrf_exempt` is a decision to accept cross-site request forgery risk, not a fix for a missing token. If a non-browser client cannot send a token, use token authentication for that endpoint and reject cookie credentials there, or require a custom header plus strict origin checks; document the trade-off. `CSRF_TRUSTED_ORIGINS` needs a scheme and exact host, and is not a substitute for correct token handling. Template forms need `{% csrf_token %}`; AJAX needs the cookie or a header the server checks.

**Sessions.** Keep `SESSION_COOKIE_HTTPONLY=True`, set `SESSION_COOKIE_SECURE` under HTTPS, choose `SameSite` deliberately (`Lax` is the default), and bound `SESSION_COOKIE_AGE`. Rotate with `cycle_key()` on login and privilege change (Django's `login()` cycles), flush on logout, and invalidate server-side sessions on password change. Signed-cookie sessions put data in the client and cannot be revoked server-side; database or cache sessions can.

**Passwords.** Do not invent hashing. Keep `AUTH_PASSWORD_VALIDATORS` enabled, use Argon2 or the current PBKDF2 default (6.1 raised PBKDF2 iterations to 1,500,000), and rehash on login when `PASSWORD_HASHERS` changes. Never log passwords or reset tokens, and make reset links single-use and short-lived.

**Authorization.** Default deny: use `LoginRequiredMiddleware` (5.1+) or an explicit `login_required`, then `permission_required(..., raise_exception=True)` or `PermissionRequiredMixin`, then object-level scoping in `get_queryset()` or the service layer. A hidden menu item is not authorization. Test by requesting the view directly as another user and expecting 403 or an empty scoped result. `is_staff` grants admin access; `is_superuser` bypasses permission checks; neither is an application role model.

**Admin exposure.** The admin is a high-value target. Do not rely on a secret path. Restrict it by network or SSO where possible, separate staff from superusers, register only what needs editing, review `has_view_permission`/`has_change_permission`, and consider a custom `AdminSite` URL plus a second factor (a third-party package or upstream SSO). Shared superuser credentials are a defect.

**File uploads.** Validate content type, extension, size and count server-side; randomize names; store outside the code path and serve with a safe content type and `Content-Disposition`. Never serve uploads as executable HTML from the app origin. Bound `DATA_UPLOAD_MAX_MEMORY_SIZE`, `FILE_UPLOAD_MAX_MEMORY_SIZE` and file counts for the endpoint.

**Middleware order.** Keep `SecurityMiddleware` first, `SessionMiddleware` before `AuthenticationMiddleware`, `CsrfViewMiddleware` before views, and `XFrameOptionsMiddleware` present. `LoginRequiredMiddleware` must come after `AuthenticationMiddleware`. Custom middleware placed before these can bypass them; read the tuple, do not assume the startproject order survived.

**Version-dependent advice.** `LoginRequiredMiddleware` is 5.1+. CSP middleware is 6.x. `CheckConstraint(condition=)` replaced `check=` (deprecated in 5.1, removed in 6.0). `SECRET_KEY_FALLBACKS` is 4.1+. Always confirm against the installed release notes.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| `DEBUG=True` or wildcard hosts in production | `check --deploy`, response bodies, per-environment diff | Set false and real hosts; redeploy; rotate anything leaked by tracebacks |
| `csrf_exempt` on a cookie-authenticated view | Correlate exemptions with auth backends | Restore CSRF or move that endpoint to token auth and reject cookies |
| Authorization only in templates | Request the view directly as an unauthorized user | Enforce in the view/queryset; add a negative test |
| Shared superuser or open admin | Review staff accounts and admin URL exposure | Separate accounts, restrict network, add second factor |
| Open redirect on `next` | Test external `next` values | Validate with `url_has_allowed_host_and_scheme` |
| Session fixation | Compare session keys before/after login | `cycle_key()` or `login()`; flush on logout |
| Weak or leaked `SECRET_KEY` | Secret scan, deploy check, git history | Rotate with fallbacks, redeploy, invalidate sessions |
| Upload served executable | Fetch the uploaded file and inspect headers | Store outside web root, serve with safe type, validate upload |

**Safety boundaries.** Do not disable CSRF, permissions or host checks to make an error go away. Do not print secrets. Do not test against production accounts or data; use a local or isolated environment. If a real credential leak is found, stop, report it without reproducing the value, and recommend rotation.

## Verification and completion criteria

```bash
python manage.py check --deploy
python manage.py test <app>.tests.test_security
```

Task-specific evidence:

- quoted `check --deploy` output before and after, with warning IDs;
- a test asserting 302/403 for anonymous and unauthorized access to each sensitive view;
- a test asserting a CSRF rejection (403) on a state-changing POST without the token, and success with it;
- a hostile `next` value rejected;
- a session-key comparison across login and privilege change;
- resolved settings diff per environment showing no development value in production.

Complete when:

- Django and Python versions and the production settings module are recorded;
- every `check --deploy` finding is resolved or explicitly accepted with a reason;
- auth, session, CSRF, permission and admin paths are traced and tested;
- settings diffs are separated from application-code fixes;
- remaining admin or legacy-auth risk is stated, and unrun checks are labeled.

## Related first-party skills

Load only what the task needs; family and parent links are advisory.

- `django` — family entry for broad Django work.
- `django-data` — models, migrations, transactions and query correctness behind permission scoping.
- `django-deployment` — environment settings, release sequencing, proxy configuration; pair on `SECURE_*`.
- `django-api` — DRF permissions, throttling, serializer exposure.
- `django-architecture` — settings composition and app structure.
- `authentication`, `authentication-authorization`, `authentication-sessions`, `authentication-credentials` — protocol and policy design Django implements.
- `security`, `security-secrets`, `security-auditing`, `security-secure-design` — threat modeling, secret lifecycle and review method.
- `backend`, `testing`, `backend-testing` — service conventions and negative-path test design.
- `python` (planned) — language and packaging; record the gap.

## External recommendations

None. `catalog/external-skills.yaml` has no verified entry that applies to Django security, so this skill relies on official Django documentation and the first-party skills above. Nothing is installed, copied or bundled.

## Sources

- Django 6.1.4 download page and support table. https://www.djangoproject.com/download/ — accessed 2026-12-08.
- Django FAQ, *What Python version can I use with Django?* https://docs.djangoproject.com/en/6.1/faq/install/ — accessed 2026-12-08.
- Django, *Security in Django*. https://docs.djangoproject.com/en/6.1/topics/security/ — accessed 2026-12-08.
- Django, *Settings reference* (sessions, CSRF, security, hosts, password hashers, middleware). https://docs.djangoproject.com/en/6.1/ref/settings/ — accessed 2026-12-08.
- Django, *Deployment checklist*. https://docs.djangoproject.com/en/6.1/howto/deployment/checklist/ — accessed 2026-12-08.
- Django, *Cross Site Request Forgery protection*. https://docs.djangoproject.com/en/6.1/ref/csrf/ — accessed 2026-12-08.
- Django, *The Django admin site*. https://docs.djangoproject.com/en/6.1/ref/contrib/admin/ — accessed 2026-12-08.
- Django 6.1 release notes (PBKDF2 iterations, CSP additions, auth changes). https://docs.djangoproject.com/en/6.1/releases/6.1/ — accessed 2026-12-08.

The dated register is [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Settings hardening](references/settings-hardening.md) | Reviewing `DEBUG`, secrets, hosts, cookies, HSTS, proxy headers and a per-environment settings diff |
| [Auth and permissions](references/auth-and-permissions.md) | Tracing login, sessions, password handling, backends, permission checks and object-level scoping |
| [CSRF, admin and uploads](references/csrf-sessions-admin.md) | Evaluating `csrf_exempt`, session rotation, admin exposure, upload handling and middleware order |
| [Failure modes](references/failure-modes.md) | A security symptom needs a cause, a detection method and a safe repair |
| [Sources](references/sources.md) | Confirming the exact version, page or date behind a claim |
