---
name: rails-security
description: "Use for Rails trust-boundary work: strong parameters and mass assignment, CSRF, authentication with the Rails authentication generator, has_secure_password, Devise or Sorcery, authorization with Pundit, CanCanCan or Action Policy, sessions and cookies, secrets, file uploads, SQL injection, security headers, CSP and admin exposure. Covers Rails-specific controls; it does not own the general authentication protocol, secret lifecycle or deployment platform."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: rails
  category: backend
  kind: capability
---

# Rails security

## Purpose and activation

Rails supplies defaults for many attacks, but the dangerous parts are the places where a developer overrides a default or trusts a value that came from the client: `permit!`, a skipped CSRF check, an authorization call that only exists in the controller, a session cookie without `httponly`, a file upload whose content type is taken from the request, or `order(params[:sort])`. This skill owns those boundaries.

The outcome is a Rails change with an explicit trust boundary, a control at the right layer (parameters, policy, session, header, storage), and an abuse test that shows the attack is blocked.

Activate when:

- parameters are permitted broadly or a role/admin field changes unexpectedly;
- CSRF is skipped or an API needs a deliberate alternative;
- authentication is added or changed (generator, `has_secure_password`, Devise, Sorcery, Rodauth);
- authorization is missing on a record load, admin namespace or API;
- sessions, cookies, remember tokens, secrets or credentials are configured or handled;
- file uploads or Active Storage direct uploads are enabled;
- SQL is assembled from user input, or security headers, CSP, HSTS and admin route exposure are reviewed.

Do not activate for generic OAuth/OIDC protocol design (`authentication-oauth-oidc`), password policy theory, or infrastructure controls; use `authentication*`, `security*` and `devops*` for those and keep the Rails adaptation here.

Version anchor, verified on 2026-12-08: Rails 8.1.4.1 is the current stable line (2026-11-04), requiring Ruby `>= 3.2.0`; Ruby 4.0.10 is the latest stable Ruby and Bundler 4.1.1 the latest Bundler. Rails 8.1.4.1 and 8.0.5.2 were security releases that included a Strong Parameters bypass in `Parameters#each_key`, a session-cookie `SameSite` fix, Active Storage issues and Action View XSS fixes. Rails 8.1 guides document `params.expect`, the authentication generator, `authenticate_by` and a CSP initializer. Confirm against the installed versions.

## When not to use

- **Generic authentication protocol, OAuth/OIDC, token design, or authorization model outside Rails**: use `authentication`, `authentication-oauth-oidc`, `authentication-credentials` or `authentication-authorization`.
- **Secret storage architecture**: use `security-secrets`; this skill covers Rails' credentials mechanics.
- **CSRF or session theory in general**: use `security-secure-design` / `authentication-sessions` for the model and this skill for Rails.
- **Deployment, TLS termination or container hardening**: use `rails-operations`, `devops-deployment` or `devops`.
- **Data modelling, migrations or locking**: use `rails-data`.
- **Controller structure**: use `rails-architecture`.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Versions | Rails, Ruby, Bundler, auth/authorization gems (Devise, Pundit, CanCanCan, Action Policy, bcrypt, rack-attack) from `Gemfile.lock` |
| Patch level | Rails version against the latest security release; `bundle exec bundle-audit check --update` if available |
| Parameters | `params.require/permit/expect/permit!` across controllers; nested attribute allows; `admin`/`role`/`tenant_id` fields |
| CSRF | `protect_from_forgery`, `skip_before_action`, API-only mode, `form_authenticity_token`, SameSite |
| Authentication/authorization | Generator or gem; password digest; `authenticate_by`; reset flows; MFA; Pundit, CanCanCan, Action Policy, ad-hoc `current_user.admin?`, admin namespaces |
| Sessions/secrets | Session store, cookie flags (`secure`, `httponly`, `same_site`), `secret_key_base`, `credentials.yml.enc`, `master.key` in git, ENV, `.env` |
| Uploads/SQL | Active Storage service, direct uploads, validations, serving path, virus scan; interpolation in `where`, `order`, `pluck`, `find_by_sql`, `execute` |
| Headers/admin | `config.force_ssl`, `default_headers`, CSP initializer, `X-Frame-Options`, `Referrer-Policy`; admin routes, namespace, IP allowlist, default accounts |
| Tests | Request/system tests for denial, parameter abuse, CSRF and upload |

```bash
bin/rails about
rg -n "permit!|params\.permit|params\.expect|skip_before_action|protect_from_forgery|authenticate_by|has_secure_password|authorize|policy|admin" app config
rg -n "where\(\"|order\(|find_by_sql|execute\(" app
bundle exec brakeman -q          # if the gem is present
```

## Workflow

1. **Name the asset and actor.** What is protected (record, tenant, admin function, file) and who may access it?
2. **Map the entry points.** Every route, controller action, job and upload that reaches the asset.
3. **Find the boundary and apply the control.** Where does untrusted input enter, and where is it trusted? Parameters for shape, policy for object access, session for identity, headers for browser behaviour, storage for files, database for integrity.
4. **Default deny.** A missing policy should fail closed; a new admin route should require auth by default.
5. **Write the abuse test.** Submit an extra field, another user's id, a foreign tenant, a bad content type, a CSRF-less request. It must fail before and pass after.
6. **Check the response and report.** Do not leak another record's existence, internal ids, stack traces or secrets; state the boundary, control, test evidence, residual risk and anything not exercised.

## Strong parameters and mass assignment

```ruby
# Explicit allowlist
def user_params
  params.require(:user).permit(:name, :email, :timezone)
end

# Rails 8.1: expect requires the key and permits the listed shape
def user_params
  params.expect(user: [:name, :email, :timezone])
end
```

- Never permit `:role`, `:admin`, `:tenant_id`, `:account_id` or a balance field from a client form; assign them from the server-side actor.
- `permit!` permits everything, including future columns. `expect(user: {})` permits an entire hash and is equally dangerous; the Rails guide warns explicitly.
- Nested attributes need `:id`, `:_destroy` and rejection of blank rows; permitting `:id` lets a client update another user's child if the parent scope is wrong.
- A request test must submit an extra field and assert it was ignored; filter sensitive parameters from logs (`config.filter_parameters`).

## CSRF

- Full-stack Rails enables forgery protection; `protect_from_forgery with: :exception` raises instead of silently resetting the session.
- `skip_before_action :verify_authenticity_token` is appropriate only for stateless token-authenticated APIs, signature-verified webhooks, or a controller with no session. Document each skip.
- API-only apps omit session middleware by default; if you add cookie sessions, you need CSRF protection again. SameSite reduces but does not replace tokens; the 8.1 release fixed a missing `SameSite` attribute. Bearer-token JSON is not CSRF-vulnerable the way cookie JSON is.

## Authentication

| Option | Use | Notes |
|---|---|---|
| Rails authentication generator | New Rails 8 app, small scope | `bin/rails generate authentication`; session-based; inspect what it creates |
| `has_secure_password` / `authenticate_by` | Custom auth with bcrypt | `authenticate_by` avoids user enumeration/timing leaks; confirm the version |
| Devise, Sorcery, Rodauth | Mature or modular gem auth | Many modules or fewer defaults; configure timeout, lockout and paranoid mode |

Rules: store a slow hash (bcrypt/argon2), never log passwords, rate-limit login and reset, use a generic error message, expire reset tokens, rotate the session on login, and require re-authentication for sensitive actions.

## Authorization

Authentication answers who; authorization answers whether. Every object load must be scoped to the actor:

```ruby
# Wrong: another user's invoice
@invoice = Invoice.find(params[:id])

# Right: scoped, or policy-checked
@invoice = current_user.invoices.find(params[:id])
# or: authorize @invoice  (Pundit), authorize! :show, @invoice (CanCanCan)
```

- Pundit: one policy per model, `authorize` in each action, `policy_scope` for index, `verify_authorized` so a forgotten call fails.
- CanCanCan: abilities per role; test the ability, not only the controller.
- Action Policy: similar with rule classes.
- Admin namespaces need a separate auth check, not only a route constraint; add an IP allowlist or MFA for high privilege.
- Do not rely on hidden UI. Test the endpoint directly as another user.

## Sessions and cookies

- Session cookie: `httponly` always, `secure` in production, `same_site` `lax` or `strict` unless cross-site is required.
- `secret_key_base` signs/encrypts cookies; rotating it invalidates every session. Prefer server-side session storage for revocation; a cookie-only session cannot be revoked before expiry.
- Rotate the session id on login and logout; store no secret in the cookie payload. Remember tokens should be single-use and stored hashed server-side.
- Use `cookies.encrypted[...]` (or `signed`) rather than raw cookies for anything the user must not read or tamper with.

## Secrets

- `config/credentials.yml.enc` plus `master.key` excluded from git, or a platform secret store. Never commit `.env`, keys or tokens; scan history and rotate anything exposed.
- Do not put secrets in `config/database.yml`, logs, error pages or job arguments. Fail fast at boot for required values.

## File uploads (Active Storage)

- Validate content type from the file's bytes, not only the client header; validate size and extension.
- Serve user files from a separate host or via signed, expiring URLs; never inline untrusted HTML/SVG on your domain. Sanitize filenames; never use the original name as a path.
- Direct uploads bypass your controller: configure allowed content types and size on blob creation. Scan for malware if files are shared, store outside the web root, and limit image processing (parsers have had RCE bugs; the 8.1 release addressed Active Storage issues).

## SQL injection

```ruby
Invoice.where("total_cents > ?", min).order(column => direction)   # safe
Invoice.where(id: ids)
Invoice.where("total_cents > #{min}")                              # unsafe
Invoice.order(params[:sort])                                      # unsafe without an allowlist
```

Allowlist `order` columns and directions, use binds or `sanitize_sql_array`, and never interpolate into `execute` or `find_by_sql`.

## Headers, CSP and TLS

- `config.force_ssl = true` enables HSTS and redirects; confirm at the proxy too.
- CSP: configure `config/initializers/content_security_policy.rb`; start report-only, then enforce. Avoid `unsafe-inline` for scripts.
- Review `X-Frame-Options`, `X-Content-Type-Options` and `Referrer-Policy` for API versus HTML; CORS is not authorization. Rate-limit login, reset, upload and expensive endpoints (`rack-attack` or the platform).

## Admin exposure

- Separate authentication and authorization for `/admin`, not a boolean on the same user model without a policy. Require MFA and an IP allowlist for high privilege, remove default accounts, protect job dashboards, and test admin routes as anonymous and as a normal user.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| `permit!` or broad `expect({})` | Code review, extra-field test | Explicit allowlist; regression test |
| Role flag mass-assigned | Extra-field test | Server-side assignment; audit |
| Missing CSRF skip justification | `rg skip_before_action` | Restore protection or document a token path |
| Authorization only in the view | Request as another user | Policy on every object load |
| Session fixation / cookie flags | Session id unchanged; inspect `Set-Cookie` | `reset_session` on login; `httponly`, `secure`, `same_site` |
| Secret committed | Secret scan | Rotate, purge, use a store |
| Upload content-type spoof | Upload a renamed file | Byte-based validation, separate host |
| SQL injection | Brakeman, tainted interpolation | Binds, allowlist ordering |
| Admin dashboard public / vulnerable patch | Anonymous request to `/admin` or job UI; `bundle-audit` | Auth + MFA + allowlist; upgrade Rails |

## Verification and completion criteria

```bash
bin/rails test test/requests test/system   # or bundle exec rspec spec/requests
bundle exec brakeman -q                     # if present
bundle exec bundle-audit check --update     # if present
bin/rails routes | rg admin
```

Add task-specific evidence: another user gets 404/403 on the record; an extra parameter is ignored; a CSRF-less request is rejected; an upload with a spoofed type is rejected; a malicious sort parameter does not change the SQL structure.

Complete when:

- the asset, actor and boundary are stated; each control is at the right layer and tested;
- the response does not leak other records or secrets;
- the Rails patch level is checked against the latest security release, and unrun checks and residual risk are reported.

## Related first-party skills

- `rails` — family entry and discovery.
- `rails-architecture`, `rails-data`, `rails-operations` — structure, persistence and release.
- `authentication`, `authentication-authorization`, `authentication-sessions`, `authentication-credentials`, `authentication-oauth-oidc` — protocol and model.
- `security`, `security-secrets`, `security-auditing`, `security-secure-design`, `frontend-security` — threat model, secret lifecycle, review and browser concerns.
- `testing`, `testing-integration`, `backend-testing`; `ruby` (planned) for language semantics, with the gap recorded.

## External recommendations

None. No verified external skill in `catalog/external-skills.yaml` applies to Rails security; official Rails security guidance plus the first-party skills above are the fallback. Nothing is installed or bundled.

## Sources

- Rails Guides, *Securing Rails Applications*, *Action Controller Overview*, *Configuring Rails Applications*, *Getting Started* (Rails 8.1.0 guide set). https://guides.rubyonrails.org/ — accessed 2026-12-08.
- Rails release announcement, 8.1.4.1/8.0.5.2 security fixes (2026-11-04). https://rubyonrails.org/2026/11/4/Rails-8.0.5.2-and-8.1.4.1-have-been-released — accessed 2026-12-08.
- RubyGems, `rails` 8.1.4.1 (Ruby `>= 3.2.0`). https://rubygems.org/gems/rails — accessed 2026-12-08.
- Ruby releases, Ruby 4.0.10 (2026-11-18). https://www.ruby-lang.org/en/downloads/releases/ — accessed 2026-12-08.
- RubyGems, `bundler` 4.1.1 (2026-11-25). https://rubygems.org/gems/bundler — accessed 2026-12-08.
- Rails API documentation. https://api.rubyonrails.org/ — consulted 2026-12-08.

Dated register: [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Parameters and CSRF](references/parameters-and-csrf.md) | Reviewing strong parameters, nested attributes or forgery protection |
| [Authentication and authorization](references/authentication-and-authorization.md) | Designing login, sessions or policy checks |
| [Files, secrets and headers](references/files-secrets-headers.md) | Handling uploads, credentials, CSP, TLS or admin exposure |
| [Failure modes](references/failure-modes.md) | A security symptom needs a cause, a test and a recovery |
| [Sources](references/sources.md) | Confirming the exact version, guide or date behind a claim |
