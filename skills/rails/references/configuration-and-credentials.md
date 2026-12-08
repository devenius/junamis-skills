# Configuration and credentials

Load this when boot behaviour, environment differences or secret handling is part of the task.

## `config.load_defaults`

`config.load_defaults <version>` in `config/application.rb` opts the app into framework defaults introduced up to that version. It is not the same as the gem version:

- a Rails 8.1 app can still run `load_defaults 7.0`;
- upgrading the gem without changing defaults preserves old behaviour, sometimes silently;
- each default is documented per version in the *Configuring Rails Applications* guide;
- changing the target is a behavioural change that needs a test pass, not a cosmetic edit.

Record the current value with `bin/rails runner 'puts Rails.application.config.load_defaults'` and read the upgrade guide before changing it.

## Environment configuration

`config/environments/development.rb`, `test.rb` and `production.rb` override application settings per environment. Typical production concerns:

- `config.cache_classes`/`enable_reloading` (version-dependent names);
- `config.eager_load = true`;
- `config.force_ssl = true` and host authorization;
- `config.log_level` and parameter filtering;
- `config.cache_store`, `config.active_job.queue_adapter`;
- `config.assets.*` and `config.public_file_server.*`;
- `config.active_record.dump_schema_after_migration`;
- `config.hosts` for allowed hostnames.

Print effective values instead of assuming a file won:

```bash
bin/rails runner 'puts Rails.application.config.force_ssl; puts Rails.application.config.active_job.queue_adapter'
```

## Credentials

Rails ships encrypted credentials:

- `config/credentials.yml.enc` is committed; `config/master.key` (or `RAILS_MASTER_KEY`) is not.
- `bin/rails credentials:edit` decrypts for editing; `bin/rails credentials:show` prints.
- Environment-specific files (`credentials/production.yml.enc`) are supported in current Rails; confirm the installed version.
- In containers, inject `RAILS_MASTER_KEY` at runtime from the platform secret store.

Rules:

1. Never commit `master.key`, a decrypted credentials file or a `.env` with real secrets.
2. Never print credentials in logs, tests, CI output or a chat transcript. Rotate anything exposed.
3. Do not use credentials as a substitute for a secret manager when the platform already has one; use whichever source is auditable and rotateable.
4. Validate required keys at boot so a missing secret fails at startup, not on the first request.

```ruby
# config/initializers/required_settings.rb (illustrative)
required = %w[ stripe_key smtp_password ]
missing = required.reject { |key| Rails.application.credentials.dig(key.to_sym).present? }
raise "Missing credentials: #{missing.join(', ')}" if missing.any?
```

## Environment variables

Use environment variables for values that differ per deployment: `DATABASE_URL`, `RAILS_MASTER_KEY`, `SECRET_KEY_BASE`, `RAILS_ENV`, `WEB_CONCURRENCY`, `PORT`. Avoid a long untyped list; group and validate them in one place. Do not put behaviour toggles that should be code review decisions into ad-hoc variables.

## Database configuration

`config/database.yml` supports `DATABASE_URL` merging, multiple databases and per-environment pools. Do not put a password literal in the file; use `<%= ENV[...] %>` or a URL from the platform. Check the pool size against Puma threads and job workers: each process has its own pool, and a small pool under many threads causes checkout timeouts.

## Version caveats

- Rails 8 apps use `config.credentials.content_path` and related settings; older apps may differ.
- `config.read_encrypted_secrets` and `secrets.yml` are legacy; do not recommend them for a current app.
- `config.active_support.key_generator_hash_digest_class` and cookie serialization defaults change with `load_defaults`.
- Confirm every setting name against the installed Rails API documentation before writing it into an initializer.

## Verification

```bash
bin/rails runner 'puts Rails.application.config.load_defaults'
bin/rails credentials:show >/dev/null && echo "credentials readable"
rg -n "master.key|credentials|ENV\[" config .gitignore
```

Report which source won, what was validated at boot and what secret was rotated or left untouched.
