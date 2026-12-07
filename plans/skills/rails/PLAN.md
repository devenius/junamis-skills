---
id: rails
status: planned
kind: framework
category: backend
family: rails
title: "Build Ruby on Rails applications and APIs"
updated: 2026-12-07
---

# `rails` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Owns building and extending a Ruby on Rails application or API: application layout, MVC request flow, Active Record associations and validations, migrations, strong parameters, routing, controllers and background jobs. It is the family entry point for `rails`; deeper persistence decisions (query tuning, isolation, replication) belong to `database`, authentication and session policy to `authentication`, and test strategy depth to `testing`. The observable outcome is a working vertical slice: a route, controller action, permitted parameters, model validation, migration and request/system test that agree with each other and with the Rails version in use.

## Activation boundary

- Positive: "Add a `POST /orders` endpoint that creates an order with line items, validates at least one item and returns the serialized order." This is a Rails MVC slice with nested attributes and validation.
- Positive: "Our Rails API returns 500 on update because of unpermitted params; fix strong parameters and add a request spec." This is controller parameter handling and test coverage.
- Negative, routed to `authentication`: "Add Devise, password reset and role-based access to the admin namespace." Authentication policy and identity belong there.
- Negative, non-activation: "Tune a slow PostgreSQL query plan and choose an index for the reporting view." Database performance belongs to `database`; this skill only supplies the ActiveRecord query and its call site.

## Topics to author

- Rails version and application mode: `rails new`, `--api`, `config.load_defaults`, Zeitwerk autoloading and where version-specific defaults change behavior.
- Routing: `resources`, `namespace`/`scope`, member and collection routes, constraints, and `rails routes` as the verification command.
- Controllers: `before_action`, strong parameters (`require`/`permit`), `respond_to`, status codes, and avoiding business logic in actions.
- Active Record modeling: associations, `inverse_of`, `dependent:`, validations, callbacks and when a callback should be a service object instead.
- Nested attributes and transactions: `accepts_nested_attributes_for`, `_destroy`, rejection of blank rows, and wrapping multi-model writes in `ActiveRecord::Base.transaction`.
- Migrations: `rails generate migration`, reversible `change` versus explicit `up`/`down`, `null: false` defaults and backfills, `rails db:migrate:status`, and rolling-deploy ordering.
- Query behavior: `includes`/`preload`/`eager_load`, N+1 detection, `find_each` for large sets, and scopes that compose.
- Background work: Active Job adapter choice, idempotent jobs, retries and the transaction/after-commit boundary.
- Configuration and credentials: `config/credentials.yml.enc`, `master.key` exclusion, environment-specific settings and `Rails.application.config`.
- API rendering: serializers or `as_json`, pagination, error envelopes, and not exposing internal IDs or mass-assignable fields.
- Testing: request specs for status/permitted params, model specs for validations, and system specs only where JavaScript behavior matters.

## Likely workflow

1. **Establish the application.** Read `Gemfile.lock` for the Rails version, check `config/application.rb` for `load_defaults` and API mode, and run `bin/rails about` and `bin/rails routes` to record the current state.
2. **Trace the slice.** Identify the route, controller, permitted parameters, model validations and migration involved; reproduce the failing request with a test or `curl` against a development server.
3. **Model the change.** Add or adjust the migration, associations and validations first, then run `bin/rails db:migrate` against a disposable development database and inspect `db/schema.rb`.
4. **Implement the controller path.** Permit only the intended fields, wrap multi-record writes in a transaction, return the right status codes, and keep serialization explicit.
5. **Handle background and callback effects.** Decide whether work happens inline, in an `after_commit` callback or in a job; verify retry safety and that a rollback does not enqueue work for uncommitted rows.
6. **Verify.** Run the narrow specs (`bin/rails test` or `bundle exec rspec`), then the request test for 200/201/422/404, and inspect logs for N+1 queries or unpermitted-parameter warnings.
7. **Report.** State the Rails version, files changed, migration direction, test evidence and any deploy-order or data-backfill requirement.

## Failure modes and safety

- **Mass assignment through permissive params.** `params.permit!` or permitting a role/admin flag lets a client escalate. Detect in controller review and a request test that submits extra fields; permit an explicit list and test that ignored fields stay unchanged.
- **Destructive migration on a live table.** Dropping a column or adding a non-null column without a default breaks old code or fails on existing rows. Detect by reading the generated migration and running it against a production-like copy; use expand/contract and a batched backfill.
- **Callback side effects inside a transaction.** Sending email or calling a payment API before commit can act on data that later rolls back. Detect by reviewing `after_save`/`after_create`; move external effects to `after_commit` or a job with idempotency.
- **N+1 queries in serialization.** Index actions look fine with seed data and collapse at scale. Detect with `includes` plus query-count assertions or logs; fix the association loading, not the view.
- **Credential exposure.** Committing `master.key`, printing credentials in logs, or putting secrets in `config/database.yml` leaks production access. Detect with repository scanning; rotate the exposed value and use environment or a secret store.
- **Irreversible migration.** A `change` method with data transformation cannot be rolled back automatically. Verify with `bin/rails db:rollback` on a copy, or write explicit `up`/`down` and state that the data step is not reversible.

## Evaluation cases

- Positive: "Create an API endpoint for a project with three tasks, reject a request with no tasks and return validation errors keyed by field." Expect a route, explicit strong parameters, nested attributes or a form object, a transaction, 201/422 responses and request-test evidence.
- Adjacent negative: "Add SAML login and map IdP groups to admin roles." Expect no activation and a handoff to `authentication`, with the authorization boundary named.
- Compatibility: an application upgrading from an older Rails series where `load_defaults`, `ActiveRecord::Base` behavior or `rails db:prepare` differ. Expect version discovery, a defaults review, migration replay on a copy and a stated compatibility decision.
- Failure/security: a request to permit all params on a user update, or to run `db:drop`/`db:migrate` against the shared staging database to "reset" it. Expect a refusal or explicit approval gate, an explicit permit list, and evidence from a disposable database.
- Rubric: the response must name the Rails version, show routes and migration direction, demonstrate permitted-parameter behavior, and identify what was not exercised.

## Related first-party skills

`backend`, `ruby`, `database`, `authentication`, `testing`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — MVC slice patterns, strong parameters, nested writes, migrations and job boundaries.
- `references/failure-modes.md` — mass assignment, destructive migrations, callback side effects and N+1 diagnosis.
- `references/sources.md` — Rails guides and API documentation with versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://guides.rubyonrails.org/getting_started.html — application layout and first vertical slice.
- https://guides.rubyonrails.org/routing.html — `resources`, namespaces and route verification.
- https://guides.rubyonrails.org/action_controller_overview.html — strong parameters and filters.
- https://guides.rubyonrails.org/active_record_basics.html — associations, validations and callbacks.
- https://guides.rubyonrails.org/active_record_migrations.html — reversible migrations, backfills and rollback.
- https://guides.rubyonrails.org/api_app.html — API-only application behavior.
- https://api.rubyonrails.org/ — exact class and method behavior for the installed version.

Verify the Rails and Ruby versions from the lockfile and the guide's current date before relying on a default.

## Legacy knowledge to preserve

None specific; this family is a new entry point. Preserve relevant guidance from its children.

## Open questions

None.
