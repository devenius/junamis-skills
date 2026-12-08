# Sources

Checked on 2026-12-08. Re-check before relying on a default; Rails guides track the current release.

| Source | Version / date | URL | Used for |
|---|---|---|---|
| `rails` gem | 8.1.4.1, 2026-11-04, Ruby `>= 3.2.0` | https://rubygems.org/gems/rails | Framework and Ruby requirement |
| Rails release announcement | 8.1.4.1 / 8.0.5.2, 2026-11-04 | https://rubyonrails.org/2026/11/4/Rails-8.0.5.2-and-8.1.4.1-have-been-released | Current stable line |
| Ruby releases | 4.0.10, 2026-11-18 | https://www.ruby-lang.org/en/downloads/releases/ | Latest stable Ruby |
| `bundler` gem | 4.1.1, 2026-11-25 | https://rubygems.org/gems/bundler | Bundler version |
| Rails Guides: Active Record Basics | 8.1.0 guide set | https://guides.rubyonrails.org/active_record_basics.html | Models, CRUD, validations, callbacks |
| Rails Guides: Active Record Querying | 8.1.0 guide set | https://guides.rubyonrails.org/active_record_querying.html | Eager loading, batching, locking, `explain` |
| Rails Guides: Active Record Migrations | 8.1.0 guide set | https://guides.rubyonrails.org/active_record_migrations.html | Reversibility, foreign keys, check constraints, schema |
| Rails Guides: Active Record Callbacks | 8.1.0 guide set | https://guides.rubyonrails.org/active_record_callbacks.html | Callback timing and transaction callbacks |
| Rails Guides: Active Record Validations | 8.1.0 guide set | https://guides.rubyonrails.org/active_record_validations.html | Validation behaviour and uniqueness |
| Rails Guides: Active Record Associations | 8.1.0 guide set | https://guides.rubyonrails.org/association_basics.html | Association options, `dependent:`, `inverse_of` |
| Rails Guides: Active Record PostgreSQL | 8.1.0 guide set | https://guides.rubyonrails.org/active_record_postgresql.html | Adapter-specific options |
| Rails API documentation | Current stable | https://api.rubyonrails.org/ | Exact helper signatures (`requires_new`, `unique_by`, `validate_foreign_key`) |

## Version caveats

- `algorithm: :concurrently`, `if_not_exists`, check constraints and composite primary keys vary by Rails version and adapter; confirm in the API docs for the installed version.
- `requires_new: true`, `upsert_all(unique_by:)` and `validate_foreign_key` are documented in the API rather than the guide pages checked here; verify they exist in the project's version before using them.
- Database behaviour (lock timeouts, isolation, concurrent index support) belongs to the engine version, not Rails; see `database-transactions` and the vendor docs.
- SQLite does not support concurrent index creation the way PostgreSQL does; do not transplant the example.
- No migration or query in this skill was executed against a real database in this authoring environment.
