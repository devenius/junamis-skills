# Rails security failure modes

Load this when a trust-boundary symptom needs a cause, a test and a recovery.

| Symptom | Likely cause | Detect | Recover |
|---|---|---|---|
| A user changed their own role | `permit` includes `role`/`admin` | Extra-field request test | Explicit allowlist; audit; revert |
| `Unpermitted parameter` ignored a needed field | Missing from permit list | Log line | Permit intentionally, not with `permit!` |
| Cross-user record access | `Model.find(params[:id])` | Request as another user | Scope to actor or policy-check |
| Index leaks other tenants | Missing `policy_scope`/tenant scope | Index as another user | Scoped relation; test |
| Admin page public | Route without auth | Anonymous request | Auth + MFA + allowlist |
| Job dashboard public | Mounted engine without auth | Anonymous request to `/sidekiq` or `/jobs` | Protect the mount |
| CSRF silently disabled | `skip_before_action` | `rg skip_before_action` | Restore or document a token path |
| API cookie session CSRF | API uses cookies without a token | Cross-site POST test | Token or custom header |
| Session fixation | Session id unchanged at login | Inspect cookie before/after | `reset_session` on login |
| Cookie readable by JS | No `httponly` | `Set-Cookie` | Add flags |
| Remember token reusable | Plain token stored | Reuse a token | Hash at rest, single use |
| Upload RCE/XSS | Trusted content type, served inline | Upload a renamed/HTML file | Byte validation, separate host, scan |
| SQL injection | Interpolated `where`/`order` | Brakeman, manual review | Binds, allowlist |
| Secret in repo | Committed key or `.env` | Secret scan | Rotate, purge, secret store |
| Vulnerable Rails | Old patch level | `bundle-audit`, version compare | Upgrade to the security release |
| Weak password hash | Fast digest | Inspect the model | bcrypt/argon2 + migration |
| No rate limit | Brute force succeeds | Load test login | `rack-attack` or platform |
| XSS in a view | `raw`/`html_safe` on user data | Grep and a payload test | Escape by default, sanitize allowlist |
| Open redirect | `redirect_to params[:return_to]` | Craft an external URL | Allowlist paths |
| SSRF | User-supplied URL fetched server-side | Craft an internal URL | Allowlist schemes/hosts, block metadata ranges |

## Mass-assignment incident

1. Reproduce with a request that submits the privileged field.
2. Inspect the log for `Unpermitted parameter` and the persisted change.
3. Revert the data change and audit who used it.
4. Narrow the permit list or move the assignment server-side.
5. Add the regression test and a log filter for the field.

## Authorization incident

1. Identify the asset and every entry point (controller, job, API, admin).
2. Test as anonymous, other user, other tenant and admin.
3. Add the policy or scope at the load site, not only the view.
4. Enable `verify_authorized` so a future omission fails.
5. Review logs for access before the fix.

## Secret exposure

1. Stop logging it; do not paste it into a report.
2. Rotate at the provider.
3. Remove from history and deploy the new value.
4. Add a scanner or `.gitignore` rule.
5. Check whether the old value was used from an unexpected location.

## Reporting

State the boundary, the control that was missing, the abuse test (before/after), the data or secret impact, the rotation or revert, and anything not verified. Never include a live secret in the report.
