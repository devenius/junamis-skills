# Sources

Checked on 2026-12-08. Security guidance changes with every Rails security release; re-check before relying on a control or a default.

| Source | Version / date | URL | Used for |
|---|---|---|---|
| Rails security release announcement | 8.1.4.1 / 8.0.5.2, 2026-11-04 | https://rubyonrails.org/2026/11/4/Rails-8.0.5.2-and-8.1.4.1-have-been-released | Strong Parameters bypass, session `SameSite`, Active Storage, XSS fixes |
| `rails` gem | 8.1.4.1, Ruby `>= 3.2.0` | https://rubygems.org/gems/rails | Version and Ruby requirement |
| Ruby releases | 4.0.10, 2026-11-18 | https://www.ruby-lang.org/en/downloads/releases/ | Latest stable Ruby |
| `bundler` gem | 4.1.1, 2026-11-25 | https://rubygems.org/gems/bundler | Bundler version |
| Rails Guides: Securing Rails Applications | 8.1.0 guide set | https://guides.rubyonrails.org/security.html | Sessions, CSRF, mass assignment, injection, headers |
| Rails Guides: Action Controller Overview | 8.1.0 guide set | https://guides.rubyonrails.org/action_controller_overview.html | `expect`, `permit`, filters |
| Rails Guides: Configuring Rails Applications | 8.1.0 guide set | https://guides.rubyonrails.org/configuring.html | `force_ssl`, cookie and header settings |
| Rails Guides: Getting Started | 8.1.0 guide set | https://guides.rubyonrails.org/getting_started.html | Authentication generator, default stack |
| Rails API documentation | Current stable | https://api.rubyonrails.org/ | `authenticate_by`, `has_secure_password`, `Params#expect` |
| OWASP Cheat Sheet Series | Accessed 2026-12-08 | https://cheatsheetseries.owasp.org/ | General control rationale (CSRF, file upload, SQL injection) |

## Version caveats

- `params.expect` is a Rails 8 API; on older Rails use `require`/`permit` and do not present `expect` as available.
- The authentication generator is Rails 8; older apps use Devise, Sorcery, Clearance or custom code.
- Default headers, CSP support, cookie defaults and `force_ssl` behaviour vary by Rails version and `load_defaults`.
- Active Storage validations and direct-upload configuration are app code, not automatic safeguards.
- Gem versions (Devise, Pundit, CanCanCan, Action Policy, bcrypt, rack-attack, brakeman, bundler-audit) come from the project's lockfile and are not asserted here.
- OWASP is general guidance; the Rails-specific control and its exact API come from the Rails guide/API for the installed version.
- No exploit or security test was executed in this authoring environment.
