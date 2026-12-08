---
name: rails
description: "Use for broad or mixed Ruby on Rails work: discovering the installed Rails, Ruby, Bundler and database versions from the lockfile; mapping application structure and the MVC request flow; diagnosing Zeitwerk autoloading, configuration and credentials problems; and selecting among the four Rails capabilities. Entry point to the Rails family; it does not replace Ruby language, frontend, database or deployment skills."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: rails
  category: backend
  kind: framework
---

# Ruby on Rails

## Purpose and activation

Rails is a full-stack Ruby web framework built from layered gems: Railties boots the application, Action Pack handles routing and controllers, Action View renders, Active Record persists, Active Job queues, and Active Support supplies shared behaviour. Most confusing defects cross those layers: a constant that Zeitwerk loads twice, a controller that permits one field too many, a migration that cannot roll back, or a job that runs against data a rolled-back transaction never committed.

The outcome is a scoped Rails change with recorded versions, a traced request path, one owning capability, and evidence from the paths that usually break: invalid input, denied access, failed migration and restart.

Activate when:

- the request names Rails but the concern is not yet clear ("make this endpoint production-ready", "our app raises 500s after deploy");
- structure, routing, models, configuration and tests interact;
- a change may cross the architecture, data, security or operations boundary and must be routed;
- an upgrade changes Ruby, Rails or Bundler assumptions;
- the same symptom could come from application code, autoloading, credentials, the database or the job adapter.

Deactivate once the task resolves to one capability; load that child directly. Do not carry the family for a single `permit` fix.

Version anchor, verified on 2026-12-08: Rails 8.1.4.1 was published 2026-11-04 and is the current stable line; Rails 8.0.5.2 was released alongside it as a security update. Ruby 4.0.10 (2026-11-18) is the latest stable Ruby, and Bundler 4.1.1 (2026-11-25) requires Ruby `>= 3.2.0`. The `rails` gem 8.1.4.1 declares Ruby `>= 3.2.0`. The published maintenance policy lists the 8.0 series security support as ended 2026-11-07. These are orientation points, not the project's versions; always discover the installed set.

## When not to use

- **Ruby language, gems, syntax or packaging only**: use `ruby` (planned); apply this skill's method and record the gap.
- **Controllers, models, views, routes and service boundaries as an architecture question**: use `rails-architecture`.
- **Active Record modelling, queries, migrations, locking or transactions**: use `rails-data`.
- **Jobs, caching, assets, deployment, health checks or containers**: use `rails-operations`.
- **Authentication, authorization, CSRF, sessions, parameters or uploads**: use `rails-security`.
- **HTML/CSS/JavaScript behaviour** with no Rails concern: use `frontend`, `frontend-forms`, `frontend-accessibility` or the detected frontend skill.
- **Database engine tuning, isolation levels or replication**: use `database`, `database-performance` or `database-reliability`; Rails supplies the call site, not the engine policy.
- **Live incident**: stabilize and roll back with `reliability-incident-response` first; resume design after recovery.

## Project discovery

Record evidence; "a typical Rails app" from memory is not evidence. Every later recommendation inherits these facts.

| Area | Evidence to collect |
|---|---|
| Runtime | `ruby -v`, `bundle -v`; Rails, Puma, database adapter and test gems from `Gemfile.lock` |
| Application | `bin/rails about`; `config/application.rb`; `config.load_defaults` value; API-only or full stack |
| Structure | `app/` subdirectories, `config/routes.rb`, engines under `engines/`, `lib/`, custom autoload paths |
| Persistence | `config/database.yml`; `db/schema.rb` or `db/structure.sql`; pending migrations from `bin/rails db:migrate:status` |
| Configuration | `config/environments/*.rb`, `config/initializers/`, credentials source, environment variables |
| Jobs and cache | `config.active_job.queue_adapter`; `config.cache_store`; Solid Queue/Sidekiq/Good Job in the lockfile |
| Frontend | importmap, Propshaft, jsbundling, Vite or a separate build; Turbo/Stimulus presence |
| Quality gates | The exact `bin/rails test`/RSpec, lint, security-scan and system-test commands CI runs |
| Acceptance | One observable check per change: a failing test, a request/response pair, a route table diff or a migration up/down |

Read-only discovery commands (run in the project; if no Ruby is available, report "not run"):

```bash
ruby -v
bundle -v
bin/rails about
bin/rails routes
bin/rails db:migrate:status
bin/rails zeitwerk:check
rg -n "load_defaults|queue_adapter|cache_store|permit\(|protect_from_forgery|has_secure_password" config app
```

If the app entrypoint, database or deployment shape cannot be established where the advice depends on it, stop and report the missing evidence.

## Workflow

1. **State the outcome.** One or two sentences: which user or caller must complete which task, and how success is observed.
2. **Inventory the runtime.** Complete the discovery table. Confirm Ruby, Rails and Bundler versions before quoting any default.
3. **Trace one request.** Follow a representative write from route through controller, strong parameters, model validation, transaction, job/callback and response rendering. Note where the transaction commits.
4. **Classify the change.** Decide whether it is structure (`rails-architecture`), persistence (`rails-data`), runtime (`rails-operations`) or trust (`rails-security`). Name the siblings deliberately not loaded.
5. **Choose the smallest slice.** One route, one controller action, one model change, one migration and one test that agree with each other.
6. **Respect the app's conventions.** Match existing service objects, serializers, form objects and test style before introducing a new pattern.
7. **Check the boundaries.** No unpermitted mass assignment; no external side effect before commit; no destructive migration without a plan; no secret in code or logs.
8. **Verify and report.** Run the narrow test, exercise the failing path, and state versions, files, migration direction, evidence and anything not exercised.

## Application structure and MVC flow

A request enters `config/routes.rb`, resolves to a controller action, runs `before_action` filters, builds a response from a model and a view or serializer, and returns through middleware. Rails uses convention over configuration: `app/models`, `app/controllers`, `app/views`, `app/jobs`, `app/services` (if the team adds it) and `config/` are the usual homes.

| Layer | Owns | Common mistake |
|---|---|---|
| Route | URL shape, HTTP verb, constraints, namespace | Business rules hidden in constraints |
| Controller | Request parsing, permitted parameters, status codes | Fat actions, `permit!`, rescue-all |
| Model | Invariants, associations, scopes, callbacks | External side effects in callbacks |
| Service/form object | Multi-model workflow, transaction boundary | A thin rename of a fat controller |
| View/serializer | Presentation and field selection | Exposing internal IDs or admin flags |
| Job | Deferred, retryable work | Enqueued before commit |
| Config/credentials | Environment and secrets | Committed `master.key`, defaults that hide misconfiguration |

## Child selection

All four children are ready and independently selectable. Never require all of them.

| Child | Load when | Do not load when |
|---|---|---|
| `rails-architecture` | Boundaries, fat models/controllers, service objects, concerns, engines, dependency direction, configuration layers or testability dominate | The task is a concrete query, parameter or deploy change |
| `rails-data` | Associations, N+1, migrations, constraints, transactions, locking or validations dominate | The schema is unchanged and the issue is request or job wiring |
| `rails-operations` | Puma, job backends, cache, assets, credentials, health checks, containers, deploy-time migrations, zero-downtime or rollback dominate | The task is a single model method or policy rule |
| `rails-security` | Strong parameters, CSRF, authentication, authorization, sessions, uploads, headers or admin exposure dominate | The question is generic data integrity with no trust boundary |

Cross-domain selection:

| Concern | Load | Notes |
|---|---|---|
| Ruby syntax, gems, Bundler without Rails behaviour | `ruby` (planned) | Record the gap |
| SQL, indexes, isolation, replication | `database`, `database-performance`, `database-transactions` | Rails supplies the call site |
| Frontend build, forms, accessibility | `frontend`, `frontend-forms`, `frontend-accessibility`, `vite-configuration` | Match the detected pipeline |
| Deployment platform, containers, CI | `devops`, `devops-deployment`, `docker` | Rails owns the release contract |
| Authentication protocol, sessions, authorization model | `authentication`, `authentication-sessions`, `authentication-authorization` | Rails adapts the library |
| Test strategy and harness | `testing`, `testing-integration`, `backend-testing` | Rails owns the framework specifics |

## Zeitwerk autoloading

Rails uses Zeitwerk in `:zeitwerk` mode. The rules that break most often:

- A file `app/services/order_importer.rb` must define `OrderImporter`; `app/services/orders/importer.rb` defines `Orders::Importer`.
- Filenames map to constants by camelizing segments; do not add a manual `require` for an autoloadable file.
- Anything under an autoload path is autoloaded eagerly in production; a constant that only exists at boot fails later.
- `lib/` is not autoloaded by default in newer apps; use `config.autoload_lib(ignore: ...)` deliberately.
- Run `bin/rails zeitwerk:check` after renaming or moving files; it fails fast on a mismatch.

Initializers run before autoloading is complete: reference classes lazily (`Rails.application.config.to_prepare`) instead of autoloading them at boot.

## Configuration and credentials

Rails reads configuration from `config/application.rb`, `config/environments/<env>.rb` and `config/initializers/`. `config.load_defaults <version>` opts into framework defaults by version; an app can run a newer gem on older defaults, so record the target value instead of assuming the gem version implies behaviour.

Secrets belong in `config/credentials.yml.enc` with `config/master.key` (or `RAILS_MASTER_KEY`) excluded from version control, or in a managed secret store. `bin/rails credentials:show` requires the key; never paste decrypted values into an issue, log or chat. Environment variables are appropriate for deploy-time values (`DATABASE_URL`, `RAILS_MASTER_KEY`, `SECRET_KEY_BASE`), not for a growing pile of unvalidated strings: fail fast at boot when a required value is missing.

## Correctness, security and operations

- **Correctness.** Route order matters (`/orders/pending` before `/orders/:id`). `params.require(:order).permit(...)` is the default boundary; nested attributes need explicit `_destroy` and rejection of blank rows. Wrap multi-model writes in `ActiveRecord::Base.transaction` and move external effects after commit.
- **Security.** Do not permit role, admin or tenant flags. Enable `protect_from_forgery`, keep CSRF tokens, use `force_ssl` in production, and authorize every object, not only the route. Rails 8.1.4.1 fixed a Strong Parameters bypass in `Parameters#each_key` and session/Active Storage issues; pin a patched version.
- **Operations.** Migrations run before the new code is fully live: use expand/contract, a single migration runner and a rollback plan. Jobs need a durable adapter; assets need a precompiled manifest. Confirm the health endpoint before declaring a deploy good.
- **Version-dependent advice.** Rails 8.1 guides describe Propshaft, importmap, Solid Queue/Cache/Cable, Kamal/Thruster deployment and the authentication generator; a Rails 7.x app may use Sprockets, `webpacker`, Sidekiq and `has_secure_password`-only auth. Always confirm against the installed versions.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Zeitwerk mismatch | `zeitwerk:check` fails; `NameError` only in production | Rename file or constant to match; remove manual requires |
| Unpermitted or over-permitted params | `Unpermitted parameter` log line, or a role flag changed by an extra field | Explicit `permit` list; request test that submits extra fields |
| Credentials unavailable | Boot fails with `MissingKeyError` | Supply `RAILS_MASTER_KEY` from a secret store; never commit the key |
| Migration blocks or fails | Deploy stalls on a lock, or `db:migrate` aborts midway | Pause, inspect `db:migrate:status`, use a concurrent/expand-contract path, backfill separately |
| Side effect before commit | Email or webhook sent, then the transaction rolls back | Move to `after_commit` or an idempotent job |
| N+1 in serialization | Query count grows with rows; logs show repeated SQL | `includes`/`preload`, `strict_loading`, query-count test |
| Wrong environment config | Works locally, fails in production | Diff `config/environments`, check credentials and adapter settings |

## Verification and completion criteria

Run the project's own commands and distinguish **passed**, **failed** and **not run**:

```bash
bin/rails zeitwerk:check
bin/rails routes
bin/rails test            # or: bundle exec rspec
bin/rails db:migrate:status
bin/rails assets:precompile   # only when assets changed
```

Add task-specific evidence: a request test for success, validation failure, denial and not-found; a migration up/down on a disposable database; a job enqueue/execute check; a diff of `db/schema.rb` or `db/structure.sql`.

Complete when:

- Ruby, Rails, Bundler and the database adapter are recorded with evidence;
- the request path was traced end to end, including failure and denial;
- the owning capability and deliberately unloaded siblings are named;
- migration direction and data-backfill requirements are explicit;
- checks that ran are reported with results, and unrun checks are labeled;
- anything not exercised is listed as residual risk.

## Related first-party skills

Load only what the task needs; family and parent links are advisory, not transitive dependencies.

- Children, all ready: `rails-architecture`, `rails-data`, `rails-security`, `rails-operations` — select with the table above.
- `backend`, `backend-http-api`, `backend-validation`, `backend-data-access`, `backend-configuration` — server-side context Rails implements.
- `ruby` (planned) — language and gem mechanics; record the gap.
- `database`, `database-migrations`, `database-transactions`, `database-performance` — schema and query depth.
- `authentication`, `authentication-sessions`, `authentication-authorization` — identity and policy consumed by `rails-security`.
- `frontend`, `frontend-forms`, `frontend-accessibility`, `vite-configuration` — views and asset builds.
- `testing`, `testing-integration`, `backend-testing` — broader test strategy.
- `devops`, `devops-deployment`, `docker`, `observability-logging` — release and runtime surroundings.
- `security-secrets` and `reliability-incident-response`/`reliability-rollback` for secrets and live failure.

## External recommendations

None. No verified external skill in `catalog/external-skills.yaml` applies to Rails, Ruby or Bundler; this family relies on the official Rails guides and API documentation plus the first-party skills above. Nothing is installed or bundled. First-party fallback: this family, its references and the selected child.

## Sources

- Ruby on Rails, *Rails Versions 8.0.5.2 and 8.1.4.1 have been released* (2026-11-04). https://rubyonrails.org/2026/11/4/Rails-8.0.5.2-and-8.1.4.1-have-been-released — accessed 2026-12-08.
- RubyGems, `rails` 8.1.4.1 (2026-11-04, requires Ruby `>= 3.2.0`). https://rubygems.org/gems/rails — accessed 2026-12-08.
- Ruby, *Releases* (Ruby 4.0.10, 2026-11-18; 3.4.13 and 3.3.14 same day). https://www.ruby-lang.org/en/downloads/releases/ — accessed 2026-12-08.
- RubyGems, `bundler` 4.1.1 (2026-11-25, requires Ruby `>= 3.2.0`). https://rubygems.org/gems/bundler — accessed 2026-12-08.
- Ruby on Rails, *Maintenance Policy*. https://rubyonrails.org/maintenance — accessed 2026-12-08.
- Rails Guides, *Getting Started*, *Routing*, *Action Controller Overview*, *Configuring Rails Applications*, *Autoloading and Reloading Constants* (guide set generated for Rails 8.1.0). https://guides.rubyonrails.org/ — accessed 2026-12-08.
- Rails API documentation for the installed version. https://api.rubyonrails.org/ — consulted 2026-12-08.

The dated register with per-claim anchors is [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Application structure](references/application-structure.md) | Mapping directories, MVC flow, engines and where a change belongs |
| [Configuration and credentials](references/configuration-and-credentials.md) | Reading `load_defaults`, environment config, credentials and boot-time validation |
| [Failure modes](references/failure-modes.md) | A Rails symptom needs a cause, a detection command and a safe recovery |
| [Sources](references/sources.md) | Confirming the exact version, page or date behind a claim |
