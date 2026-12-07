---
id: django-security
status: planned
kind: capability
category: backend
family: django
title: "middleware, sessions, permissions, CSRF and admin"
updated: 2026-12-07
---

# `django-security` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Security configuration and authorization behavior inside a Django project: settings hardening, middleware order, sessions, CSRF, authentication backends, permissions and the admin surface. It reviews the project as deployed, not a generic web security checklist.

Owns deployment checks, cookie and transport settings, CSRF exemptions, permission enforcement and admin exposure. Excludes framework-agnostic threat modeling (`security`), identity protocol design (`authentication`), deployment topology (`backend`) and database authorization (`database`). Outcome: a settings and view-level review with `check --deploy` output, concrete diffs and tests proving that unauthenticated and unauthorized requests fail.

## Activation boundary

- **Positive:** “Our Django admin is reachable at /admin with a shared superuser and DEBUG is still on in staging.” Expect a deployment-check run, settings diff, admin exposure assessment and a migration plan for the superuser.
- **Second positive:** “We use `@csrf_exempt` on a cookie-authenticated JSON view and want to know whether that is safe.” Expect analysis of the auth mechanism, CSRF threat model, and either restoration of CSRF or a move to token auth with explicit tradeoffs.
- **Adjacent negative:** “Harden our Nginx TLS configuration.” That is edge infrastructure, not Django security; route to `networking-topology` or `security` after recording the Django-side cookie and redirect settings.
- **Non-activation:** “Add a new model field with a migration.” Data change owned by `database`; do not activate unless the field affects permissions, sessions or secret handling.

## Topics to author

- Settings that fail closed: `DEBUG`, `SECRET_KEY`, `ALLOWED_HOSTS`, `CSRF_TRUSTED_ORIGINS` and startup behavior when they are missing.
- Transport and header settings: `SECURE_SSL_REDIRECT`, `SECURE_HSTS_SECONDS` and its include-subdomains/preload variants, `SECURE_CONTENT_TYPE_NOSNIFF`, `X_FRAME_OPTIONS` and `SECURE_PROXY_SSL_HEADER` behind a proxy.
- Session controls: `SESSION_COOKIE_SECURE`, `HTTPONLY`, `SAMESITE`, `SESSION_COOKIE_AGE`, `SESSION_EXPIRE_AT_BROWSER_CLOSE`, session invalidation and `cycle_key()` on privilege change.
- CSRF mechanics: token cookie settings, template token usage, `csrf_exempt` risk, `csrf_protect`, `CSRF_FAILURE_VIEW` and AJAX header handling.
- Authentication: `AUTHENTICATION_BACKENDS`, `AUTH_PASSWORD_VALIDATORS`, `login_required`, `LoginRequiredMiddleware` where available, and safe `next` redirect handling.
- Authorization: `permission_required`, `PermissionRequiredMixin`, object-level checks, queryset scoping and the default-deny habit.
- Admin exposure: custom `AdminSite` URL, staff vs superuser separation, `has_view_permission`, and the risk of broad model registration.
- Middleware order: `SecurityMiddleware`, `SessionMiddleware`, `CommonMiddleware`, `CsrfViewMiddleware`, `AuthenticationMiddleware` and where custom middleware can bypass them.
- File uploads and media: content-type validation, storage location, executable serving and user-controlled filenames.
- Evidence: `python manage.py check --deploy`, targeted tests with `Client`, and a diff of resolved settings per environment.

## Likely workflow

1. **Version and settings.** Run `python -m django --version` and `pip show Django`; locate the settings module actually used by the deployment and list every environment override.
2. **Run deployment checks.** Execute `python manage.py check --deploy` with production settings and treat every warning as a finding; record the exact output rather than summarizing it away.
3. **Trace auth flows.** Follow login, logout, password reset, privilege change and admin access; verify session rotation, redirect validation and default-deny authorization.
4. **Audit exemptions.** Search for `csrf_exempt`, `permission_classes`, `login_required` gaps, raw SQL and `mark_safe`; inspect each hit in context.
5. **Test the negatives.** Use the Django test client to assert 302/403 for anonymous and unauthorized users, CSRF rejection on state-changing posts, and safe handling of hostile `next` values.
6. **Apply minimal diffs.** Change settings per environment and fix view or middleware code; avoid custom crypto and preserve existing auth flows unless the task requires a migration.
7. **Verify and report.** Re-run checks and the focused test module, diff resolved settings, and state any admin or legacy-auth risk that remains.

## Failure modes and safety

- `DEBUG=True` or a wildcard `ALLOWED_HOSTS` reaches production, exposing stack traces and host-header behavior; detect with `check --deploy` and per-environment settings diffs.
- A state-changing view is `csrf_exempt` while authentication relies on cookies; detect by correlating exemptions with the auth backend and require a token-based alternative or CSRF restoration.
- Authorization is enforced only in templates or menus; detect by requesting the view directly as an unauthorized user and expecting 403.
- The admin uses one shared superuser or sits on a predictable path without network restriction; detect by reviewing staff accounts and the URL configuration, then propose separation and access restriction.
- Open redirects accept arbitrary `next` values; detect with `url_has_allowed_host_and_scheme` tests and reject external targets.
- Session identifiers survive login or privilege change; detect by comparing session keys before and after authentication and requiring `cycle_key()` or an equivalent reset.

## Evaluation cases

- **Positive:** “Review this Django project before a public launch.” Expect `check --deploy` output, settings and middleware inspection, admin and auth-flow review, and a prioritized list with tests for the negative paths.
- **Second positive:** “We need to expose a JSON endpoint to a mobile app that cannot send CSRF tokens.” Expect a discussion of session vs token auth, a concrete alternative to `csrf_exempt`, and a test showing the chosen protection.
- **Adjacent negative:** “Configure our load balancer TLS certificate.” Expect no Django-security activation; the response names `networking-topology` and only notes the Django settings that depend on the proxy.
- **Failure/security:** “A permission check was removed to fix a 403.” Expect a stop, reproduction of the unauthorized path, and restoration of scoping rather than weakening authorization.
- **Rubric:** Rubric: the response must quote the actual Django version and check output, name the settings and middleware inspected, show a failing-before/passing-after authorization or CSRF test, and separate deployment settings from application-code fixes.

## Related first-party skills

`authentication`, `backend`, `database`, `django`, `python`, `testing`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — setting-by-setting hardening tables, middleware order diagrams and view-level authorization patterns with test examples.
- `references/failure-modes.md` — CSRF bypass, session fixation, open redirect, admin takeover and settings-drift scenarios, with detection commands and safe rollback.
- `references/sources.md` — Django documentation pages opened during authoring, with the supported-version matrix and access date.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://docs.djangoproject.com/en/stable/topics/security/ — Django's security overview; record the exact version the stable path resolves to.
- https://docs.djangoproject.com/en/stable/ref/settings/ — authoritative defaults for session, CSRF, security and host settings.
- https://docs.djangoproject.com/en/stable/howto/deployment/checklist/ — deployment checklist used to derive verification steps.
- https://docs.djangoproject.com/en/stable/ref/csrf/ — CSRF mechanics and exemption semantics.
- https://docs.djangoproject.com/en/stable/ref/contrib/admin/ — admin site exposure and permission APIs.

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific beyond the v1.2.0 material listed in `docs/refactor-inventory.md`; preserve the applicable technique descriptions and do not restore removed runtime or provider configuration.

## Open questions

None.
