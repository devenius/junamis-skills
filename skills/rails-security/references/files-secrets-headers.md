# Files, secrets and headers

Load this when handling uploads, credentials, CSP/TLS or admin exposure.

## File uploads with Active Storage

```ruby
class Document < ApplicationRecord
  has_one_attached :file
  validate :acceptable_file

  private

  def acceptable_file
    return unless file.attached?

    errors.add(:file, "too large") if file.byte_size > 10.megabytes
    errors.add(:file, "unsupported") unless %w[application/pdf image/png image/jpeg].include?(file.content_type.to_s)
    errors.add(:file, "bad extension") unless %w[.pdf .png .jpg .jpeg].include?(File.extname(file.filename.to_s).downcase)
  end
end
```

`file.content_type` is metadata from the client or Active Storage's identification; it is not proof of the bytes. For high risk:

- inspect the magic bytes or run a parser in a sandbox;
- allowlist extension and content type;
- cap size at the web server and at blob creation;
- scan for malware before serving to others;
- store outside the web root and serve via signed, expiring URLs from a separate host;
- never serve untrusted SVG/HTML inline on your origin;
- configure direct uploads explicitly (content type, size), because they bypass the controller;
- keep image-processing libraries patched: parsers have had RCE bugs, and the Rails 8.1 security release addressed Active Storage issues.

## Secrets

- `config/credentials.yml.enc` is committed; `config/master.key` and `RAILS_MASTER_KEY` are not.
- `bin/rails credentials:edit` / `credentials:show`; never paste decrypted output into a ticket or chat.
- Use the platform secret store in production and inject at runtime; do not bake into images.
- `SECRET_KEY_BASE` signs cookies; rotate deliberately (all sessions invalidate).
- Scan history, rotate exposed values, and do not put secrets in `database.yml`, logs, error pages or job arguments.
- Filter parameters: `config.filter_parameters += [:password, :token, :secret]`.
- Fail fast at boot when a required credential is missing.

## Security headers and TLS

```ruby
# config/application.rb or environment file
config.force_ssl = true
```

- HSTS: sent by `force_ssl`; confirm the proxy does not strip it and that subdomains are intentional.
- CSP: `config/initializers/content_security_policy.rb`. Start report-only, collect violations, then enforce `default-src 'self'`. Avoid `unsafe-inline` for scripts; use nonces or hashes for inline JSON.
- `X-Frame-Options`/`frame-ancestors`: prevent clickjacking.
- `X-Content-Type-Options: nosniff`: prevent MIME sniffing.
- `Referrer-Policy`: limit leakage of URLs with ids.
- CORS: `rack-cors` for real origins only; it is not authorization.
- Cookies: `secure`, `httponly`, `same_site`.
- Rate limits: login, reset, upload, search, expensive endpoints (`rack-attack`).

## SQL injection review

```bash
rg -n 'where\(".*#\{|order\(.*params|find_by_sql|execute\(' app
```

- Use binds (`where("x > ?", v)`), hash conditions (`where(x: v)`) or `sanitize_sql_array`.
- Allowlist dynamic column names and directions.
- Never interpolate into `order`, `select`, `group`, `joins` or `execute` with user input.
- `Arel` is safe only when built from trusted attributes.

## Admin and operational UI

- `/admin`, `/sidekiq`, `/jobs`, `/good_job`, `/solid_queue` must require authentication.
- Use a separate policy, MFA and IP allowlist for high privilege.
- Remove default accounts and change seeded passwords.
- Test anonymous and normal-user access to each route; a 200 is a finding.
- Confirm the route list: `bin/rails routes | rg 'admin|jobs|sidekiq'`.

## Verification

```bash
bin/rails routes | rg 'admin|jobs|sidekiq'
bundle exec brakeman -q                 # if present
bundle exec bundle-audit check --update # if present
curl -sI https://app.example/ | rg -i 'strict-transport|content-security|x-frame|referrer'
```

Report each control, where it is enforced and the test that proves it. Do not claim a header or CSP is active without an observed response.
