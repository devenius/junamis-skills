# Rails application structure

Load this when you need to decide where a change belongs, trace a request, or explain why a constant is loaded twice.

## Directory map

| Path | Purpose | Notes |
|---|---|---|
| `app/models` | Active Record models, value objects, concerns | Domain invariants live here |
| `app/controllers` | Request handling and filters | Keep actions thin; move workflows out |
| `app/views` | ERB/Builder templates and partials | Presentation only |
| `app/helpers` | View helpers | Avoid query logic |
| `app/jobs` | Active Job classes | Must be idempotent and serializable |
| `app/mailers` | Action Mailer classes and views | Deliver with `deliver_later` |
| `app/services` | Service/form objects (team convention, not framework) | The transaction boundary often lives here |
| `app/serializers` | JSON shaping (team convention) | Explicit field allowlist |
| `config` | `application.rb`, `environments/`, `initializers/`, `routes.rb`, `database.yml`, `credentials.yml.enc` | Boot order matters |
| `db` | `migrate/`, `schema.rb` or `structure.sql`, `seeds.rb` | Schema is authoritative, not the model |
| `lib` | Non-autoloaded code by default | Opt in with `config.autoload_lib` |
| `engines/` or `components/` | Mounted engines / isolated domains | Each has its own autoload root |
| `test` or `spec` | Framework tests | Mirror the app structure |
| `bin` | `rails`, `setup`, `dev`, `jobs`, `kamal` | Project-specific binstubs |

## Request lifecycle

1. Rack middleware (host authorization, SSL, session, cookies, CSRF) runs in `config/application.rb` order.
2. `config/routes.rb` matches the request and dispatches to `Controller#action`.
3. `before_action` filters run (authentication, set tenant, authorize).
4. The action reads `params`, performs work, and renders or redirects.
5. Active Record queries run; callbacks may fire inside the action's implicit transaction.
6. The response is rendered (view, JSON, redirect) and returned through middleware.

Trace a write by reading the route, the controller action, the permitted parameters, the model validations, the transaction boundary and the callback/job that runs after it. A bug is often a disagreement between two of those five.

## Where should this code live?

| Symptom | First move | Avoid |
|---|---|---|
| Controller action > ~15 lines or touches three models | Extract a form/service object with one public method | Renaming the fat action |
| Model has a callback that calls an external service | Move to `after_commit` or a job | `after_save` HTTP calls |
| Same validation in several models | A validator object or shared concern | Copy-paste |
| Controller renders different shapes per role | A serializer/presenter with explicit fields | `to_json(except: ...)` sprawl |
| A whole bounded area with its own routes | An engine or namespaced module | Global helpers |
| One-off script over all rows | A rake task or job using `find_each` | `Model.all.each` |

## Engines and concerns

- **Engines** give a self-contained area its own routes, models, views and tests. Use them for genuinely separable domains or a reusable product, not to avoid naming a namespace.
- **Concerns** (`include Foo`) share behaviour across models/controllers. Keep them narrow; a concern that assumes host callbacks is harder to test than a plain object.
- **`ActiveSupport::Concern`** provides `included` blocks and `class_methods`; prefer explicit module methods when you do not need that.

## Autoloading

`bin/rails zeitwerk:check` is the authority. Common causes of `NameError` in production but not development:

- a file or directory name that does not match the constant (`api_v1_controller.rb` vs `Api::V1Controller`);
- a manual `require` of an autoloadable file;
- an initializer that references a constant at boot;
- a gem or `lib/` file that is not on an autoload path;
- a class reopened under a different namespace.

Production eager-loads the application; development reloads it. A constant defined only as a side effect of another file's load order works in development and fails in production.

## Configuration layers

Order of precedence is roughly: defaults from `load_defaults`, `config/application.rb`, `config/environments/<env>.rb`, initializers, then environment variables read by the app or gems. When two layers disagree, print the effective value at boot (`Rails.application.config.x.foo`) instead of reasoning from filenames.

## Verification

```bash
bin/rails about
bin/rails routes --expanded
bin/rails zeitwerk:check
bin/rails runner 'puts Rails.application.config.load_defaults'
```

Report the structure you found, the layer you changed and the evidence that the request path still works.
