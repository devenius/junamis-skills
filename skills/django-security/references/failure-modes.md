# Failure modes: Django security

Each entry gives the symptom, evidence, cause and a safe repair. Never reproduce a real secret or attack production accounts.

## 1. Debug page or wildcard hosts in production

- **Symptom:** a stack trace, settings dump or SQL is visible; any Host header is accepted.
- **Evidence:** `check --deploy`, response body, resolved `DEBUG`/`ALLOWED_HOSTS` per environment.
- **Cause:** a development settings module imported in production, or a truthy string parsed as a boolean.
- **Repair:** set `DEBUG=False`, exact `ALLOWED_HOSTS`, parse booleans explicitly, fail fast at startup. Rotate anything exposed by the traceback (secrets, keys, tokens).

## 2. CSRF exemption on a cookie-authenticated view

- **Symptom:** a JSON endpoint accepts cross-site POSTs with the user's cookie.
- **Evidence:** `csrf_exempt` hits correlated with `SessionAuthentication` or cookie auth; a cross-origin test request.
- **Cause:** CSRF disabled to stop 403s instead of sending a token.
- **Repair:** restore CSRF and send the header/token, or move the endpoint to token auth and reject cookie credentials. Add a test that a request without the token fails.

## 3. Authorization only in the UI

- **Symptom:** a menu item is hidden but the URL works for any logged-in user.
- **Evidence:** direct request as another user returns 200 with data.
- **Cause:** permission logic in templates or client code.
- **Repair:** enforce in the view and scope the queryset; return 403 or 404. Add negative tests for anonymous, wrong tenant and wrong role.

## 4. Session fixation

- **Symptom:** the session key is unchanged after login or privilege elevation.
- **Evidence:** session key before/after, `cycle_key()` call sites.
- **Cause:** custom login that sets `request.user` without calling `login()` or cycling.
- **Repair:** use `django.contrib.auth.login`, which cycles, or call `cycle_key()` explicitly; flush on logout; test it.

## 5. Open redirect

- **Symptom:** `/login?next=https://evil.example` redirects off-site after login.
- **Evidence:** test with external and protocol-relative `next` values.
- **Cause:** trusting `request.GET["next"]`.
- **Repair:** validate with `django.utils.http.url_has_allowed_host_and_scheme`, allow only your hosts and http/https, and default to a safe page.

## 6. Admin takeover

- **Symptom:** one shared superuser, a predictable `/admin`, no second factor, ex-staff still active.
- **Evidence:** user list (`is_staff`, `is_superuser`, `is_active`), admin URL, network exposure, login logs.
- **Cause:** convenience over separation.
- **Repair:** named accounts, least privilege, deactivate leavers, restrict by network or SSO, add a second factor, review registrations.

## 7. Secret leakage

- **Symptom:** `SECRET_KEY`, database password or API key in git, an image layer, logs or a traceback.
- **Evidence:** secret scan, image inspection, log search. Do not print the value.
- **Cause:** committed `.env`, hard-coded fallback, logging of settings.
- **Repair:** rotate, remove from history and artifacts, use a secret store, add a scanner to CI, and invalidate sessions/tokens signed with the old key.

## 8. Upload served as executable content

- **Symptom:** an uploaded `.html` or `.svg` executes on the app origin.
- **Evidence:** fetch the uploaded file and inspect `Content-Type` and `Content-Disposition`.
- **Cause:** serving `MEDIA_ROOT` from the app or allowing user-controlled types.
- **Repair:** serve from a separate domain or storage, force safe content types, validate uploads, randomize names, and never render them as HTML.

## 9. Middleware bypass

- **Symptom:** a custom middleware returns a response before authentication or CSRF runs, or an entry was removed.
- **Evidence:** the actual `MIDDLEWARE` tuple and a test that hits the path without credentials.
- **Cause:** middleware order drift or an early-return shortcut.
- **Repair:** restore the order, move the shortcut after the security middleware, and add a regression test.

## 10. Weak password handling

- **Symptom:** MD5/SHA1 hashes, disabled validators, or passwords in logs.
- **Evidence:** `PASSWORD_HASHERS`, `AUTH_PASSWORD_VALIDATORS`, log search.
- **Cause:** legacy code or copy-pasted snippets.
- **Repair:** move to Argon2 or current PBKDF2, keep old hashers for verification, rehash on login, enable validators, and stop logging credentials.

## Reporting

State the finding, its evidence, its impact, and the fix with a verification step. If exploitation would require touching real accounts or data, stop and recommend an authorized test instead. If a live secret leaked, report the fact and location without the value, and recommend immediate rotation.
