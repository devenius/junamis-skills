# Authentication and authorization

Load this when adding login, sessions or policy checks.

## Authentication versus authorization

- **Authentication** establishes the actor: login, session, token, MFA.
- **Authorization** decides whether that actor may do this to this object: policies, scopes, roles.

A route constraint or a hidden button is neither. Test both as an anonymous user and as a different authenticated user.

## Authentication options

| Option | Use | Notes |
|---|---|---|
| Rails authentication generator | New Rails 8 app | `bin/rails generate authentication`; creates a session model, controller concerns and password reset; read it before extending |
| `has_secure_password` | Small custom auth | Requires `bcrypt`; provides `authenticate` |
| `authenticate_by` | Credential check | Takes a hash; designed to reduce timing/user enumeration; confirm the version |
| Devise | Full feature set | `paranoid`, `timeoutable`, `lockable`, `trackable`; many modules |
| Sorcery / Rodauth | Lighter / Rack-native | Fewer defaults, different integration |

Regardless of the library:

- store a slow hash (bcrypt/argon2), never plaintext or a fast hash;
- rate-limit login, reset and MFA;
- return a generic failure message;
- rotate the session id on login and logout (`reset_session`);
- expire reset tokens and make them single-use;
- require re-authentication for email/password/MFA changes;
- log security events without secrets.

## Sessions and cookies

```ruby
# Rails cookie session shape
cookies.encrypted[:remember_token] = {
  value: token,
  expires: 30.days,
  httponly: true,
  secure: Rails.env.production?,
  same_site: :lax
}
```

- `httponly` stops JavaScript reads; `secure` stops plaintext transport; `same_site` limits cross-site sends.
- A cookie-only session cannot be revoked before expiry; a server-side session can. Choose per risk.
- `secret_key_base` rotation logs everyone out; plan it.
- Remember tokens should be random, hashed at rest, single-use, and scoped.

## Authorization patterns

```ruby
# Pundit
authorize @invoice
policy_scope(Invoice)              # index
after_action :verify_authorized    # fail when a call is missing

# CanCanCan
authorize! :update, @invoice
```

- Scope every load: `current_user.invoices.find(id)` is a simple, effective policy.
- Put the policy call in the layer that loads the object, not only the controller, so a job or service cannot bypass it.
- `verify_authorized`/`verify_policy_scoped` turn a forgotten call into a failure.
- Roles: prefer explicit permissions over a boolean; an admin flag checked in ten places will diverge.
- Tenant isolation: a default scope can hide a bug and leak in joins; use explicit scopes and tests.
- Admin and job dashboards need their own auth, MFA and allowlist.

## Tests

```ruby
# request spec sketch
it "hides another user's invoice" do
  sign_in create(:user)
  invoice = create(:invoice)   # owned by someone else
  get invoice_path(invoice)
  expect(response).to have_http_status(:not_found)
end
```

Cover: anonymous, owner, other user, admin, wrong tenant, and the index scope. Assert the response body does not contain the other record's data.

## Failure modes

| Failure | Detection | Fix |
|---|---|---|
| Auth in view only | Request as another user | Policy on every load |
| Session fixation | Id unchanged at login | `reset_session` |
| User enumeration | Different messages/timing | Generic message, `authenticate_by`, rate limit |
| Missing MFA on admin | Login as admin without a second factor | Enforce MFA for privileged roles |
| Over-broad ability | CanCanCan ability returns true for all | Test the ability matrix |
| Default admin account | Seed with known password | Remove or force rotation |
| Token in URL | Reset link logged | Single-use, short-lived, POST the change |
