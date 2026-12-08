# Authentication, sessions, passwords and permissions

Load this when tracing who can log in, how the session changes, or whether a view enforces authorization.

## Authentication backends

`AUTHENTICATION_BACKENDS` is an ordered list; the first backend that can authenticate decides. The default `ModelBackend` checks `is_active` and user permissions.

- Keep `is_active` meaningful and deactivate departed users instead of deleting audit history.
- Custom backends must not return a user for `None` or bypass the password check.
- `AUTH_USER_MODEL` should be a custom user from the start; changing it later is a difficult migration.
- Test each backend: wrong password, inactive user, unknown user, and a backend that raises instead of returning `None`.

## Login, logout and session rotation

```python
from django.contrib.auth import login, logout, update_session_auth_hash

def my_login(request):
    user = authenticate(request, username=..., password=...)
    if user is not None:
        login(request, user)          # cycles the session key
        ...
```

- `login()` calls `cycle_key()` when an anonymous session exists; verify rather than assume, especially in custom flows.
- On password change, call `update_session_auth_hash(request, user)` for the current user and invalidate other sessions where the session engine supports it.
- `logout()` flushes the session. Do not keep a session ID after logout.
- Session fixation test: record `request.session.session_key` before login and assert it changed after.
- `SESSION_COOKIE_AGE` bounds lifetime; `SESSION_EXPIRE_AT_BROWSER_CLOSE` shortens it; `SESSION_SAVE_EVERY_REQUEST` changes write load.

## Session engines

| Engine | Revocable server-side | Notes |
|---|---|---|
| `db` (default) | Yes | Extra database read per request; inspect and purge rows |
| `cache` | Yes, until eviction | Loss of cache logs everyone out; choose TTL deliberately |
| `cached_db` | Yes | Cache with database persistence |
| `signed_cookies` | No | Data lives in the client; cannot revoke without a key change; keep it small |

For high-security flows, prefer a server-side engine so a stolen session can be invalidated.

## Passwords

```python
AUTH_PASSWORD_VALIDATORS = [
    {"NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator"},
    {"NAME": "django.contrib.auth.password_validation.MinimumLengthValidator"},
    {"NAME": "django.contrib.auth.password_validation.CommonPasswordValidator"},
    {"NAME": "django.contrib.auth.password_validation.NumericPasswordValidator"},
]
```

- Do not weaken validators to satisfy a test; create test passwords that pass.
- `PASSWORD_HASHERS` order matters: the first is used for new hashes, all are tried for verification. Argon2 requires `argon2-cffi`; PBKDF2 is the default and its iteration count rises across releases (6.1: 1,500,000).
- Changing hashers is safe if old hashers stay in the list; Django rehashes on login when the hash is outdated.
- Reset tokens are single-use and expire; do not log them, and do not expose whether an account exists in a reset response.

## Permissions and object-level authorization

```python
from django.contrib.auth.decorators import login_required, permission_required

@login_required
@permission_required("orders.change_order", raise_exception=True)
def edit_order(request, pk):
    order = get_object_or_404(Order.objects.filter(owner=request.user), pk=pk)
    ...
```

- `permission_required` without `raise_exception=True` redirects to login, which can hide a missing 403 in tests.
- `PermissionRequiredMixin` and `LoginRequiredMixin` order: login first, permission second.
- A model permission is not object-level authorization. Scope the queryset to the tenant or owner; return 404 rather than leaking existence.
- `request.user.has_perm()` checks the active backend; superusers get every permission. Do not use `is_staff` as an application role.
- `LoginRequiredMiddleware` (5.1+) makes the default deny, but it must be explicitly bypassed for public views, and it does not replace per-object checks.

## Negative tests

```python
class OrderAccessTests(TestCase):
    def test_anonymous_redirected(self):
        self.assertEqual(self.client.get("/orders/1/").status_code, 302)

    def test_other_tenant_forbidden(self):
        self.client.force_login(other_user)
        self.assertEqual(self.client.get("/orders/1/").status_code, 403)

    def test_csrf_rejected(self):
        client = Client(enforce_csrf_checks=True)
        client.force_login(user)
        self.assertEqual(client.post("/orders/1/", {"x": 1}).status_code, 403)
```

- Use `Client(enforce_csrf_checks=True)`; the default client bypasses CSRF and will not catch a broken form.
- Test 401/302, 403 and a successful owner path.
- Never point tests at production accounts or data.
