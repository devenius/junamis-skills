# Sessions and CSRF

## When to load this reference

Load when configuring Flask session cookies, Flask-Login session protection, or CSRF protection and its exemptions.

## What the Flask session is

The default session is a cookie signed with `SECRET_KEY` (ItsDangerous), not encrypted. The client can read every value; it cannot change one without the key. Never store secrets, tokens or authorization decisions that the client must not see or influence. For server-side state use a session-interface backend (for example Flask-Session) and still set cookie flags.

```python
app.config.update(
    SECRET_KEY=load_secret(),          # environment / secret store
    SESSION_COOKIE_SECURE=True,        # HTTPS only
    SESSION_COOKIE_HTTPONLY=True,      # default
    SESSION_COOKIE_SAMESITE="Lax",     # recommended
    PERMANENT_SESSION_LIFETIME=timedelta(hours=12),
)
```

Defaults in Flask 3.1: `HTTPONLY=True`, `SECURE=False`, `SAMESITE=None`, lifetime 31 days. `SESSION_COOKIE_PARTITIONED` (3.1+) implies `Secure`. `SESSION_COOKIE_DOMAIN=None` is safest (exact host). Use a `__Host-` prefixed name only with `Secure`, `Path=/` and no domain.

## Login and session lifecycle

```python
@app.post("/login")
def login():
    user = authenticate(request.form["email"], request.form["password"])
    if user is None:
        abort(401)
    session.clear()                 # drop any pre-login state
    login_user(user, remember=False)
    session.permanent = True
    return redirect(url_for("index"))
```

- Regenerate the session on login and on privilege change; test that the pre-login cookie no longer authenticates.
- `logout_user()` plus `session.clear()` on logout; delete the remember cookie too.
- `login_manager.session_protection = "strong"` invalidates a session whose identifying data changes; it is a defense, not a substitute for rotation.
- Sensitive actions should require a fresh login (`fresh=True` / `confirm_login()`).
- `PERMANENT_SESSION_LIFETIME` bounds replay of a stolen cookie; shorter is safer for privileged areas.

## Authorization is separate

`@login_required` proves *someone* is logged in. It does not prove they may touch this object. Add an object-level check:

```python
def get_invoice(invoice_id):
    invoice = db.session.get(Invoice, invoice_id)
    if invoice is None or invoice.tenant_id != g.tenant_id:
        abort(404)                  # do not reveal existence
    return invoice
```

Prefer a policy/service function reused by views rather than checks scattered in templates.

## CSRF with Flask-WTF

```python
from flask_wtf import CSRFProtect
csrf = CSRFProtect()
csrf.init_app(app)
```

- HTML forms: render the token (`{{ csrf_token() }}` or a WTForms form's hidden field).
- Fetch/XHR: send the token in `X-CSRFToken`; expose it from a same-origin page or a cookie read by JS (double-submit) according to the project's design.
- JSON APIs authenticated by a bearer token, not a cookie, are not CSRF-vulnerable; exempt only those, explicitly:

```python
@csrf.exempt
@bp.post("/webhooks/stripe")
def stripe_webhook():
    verify_signature(request)      # the exemption requires another proof
```

- Never set `WTF_CSRF_ENABLED=False` to make tests or an API pass. In tests, fetch a token or disable it only for the specific test app and document why.
- `SameSite` reduces CSRF but does not replace tokens; `SameSite=None` requires `Secure` and increases exposure.
- Token errors are 400 by default; return a consistent JSON error for API clients.

## Test assertions

```python
def test_login_rotates_session(client):
    with client:
        client.get("/login")                 # old session
        old = session.get("_id")
        client.post("/login", data={...})
        assert session.get("_id") != old

def test_missing_csrf_changes_nothing(client, db_row):
    response = client.post("/admin/delete/1", data={})
    assert response.status_code == 400
    assert db_row_still_exists(1)
```

Also assert the `Set-Cookie` flags (`Secure`, `HttpOnly`, `SameSite`) on an HTTPS test request.
