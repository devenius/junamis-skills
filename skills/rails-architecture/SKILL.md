---
name: rails-architecture
description: "Use when designing or reviewing the structure of a Rails application: app versus domain boundaries, service objects versus fat models, concerns, engines, dependency direction, configuration layers and testability. Covers Rails-specific structure decisions; it does not own Active Record query/migration mechanics, security controls, deployment or Ruby language conventions."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: rails
  category: backend
  kind: capability
---

# Rails architecture

## Purpose and activation

Rails makes the first 80% easy and the boundary between application code and domain rules invisible. Left alone, logic accumulates in controllers and models until a callback chain, a service directory and three competing patterns all exist. This skill owns that structure: where responsibilities live, which way dependencies point, how an engine or concern earns its place, and whether the result is testable.

The outcome is a structure decision with a written rationale, a dependency diagram of the affected area, and tests that prove the boundary.

Activate when:

- a controller action or model has grown into a workflow with several collaborators;
- the team debates service objects, form objects, interactors, concerns or engines;
- an engine, component or namespace needs a clear ownership boundary;
- configuration is spread across initializers, `load_defaults`, environment files and credentials;
- tests require the whole application to exercise one rule;
- two areas of the app reach into each other's internals.

Do not activate for a single query, a migration, a `permit` list or a deploy script; those belong to `rails-data`, `rails-security` or `rails-operations`.

Version anchor, verified on 2026-12-08: Rails 8.1.4.1 is the current stable line (published 2026-11-04), requiring Ruby `>= 3.2.0`; Ruby 4.0.10 is the latest stable Ruby and Bundler 4.1.1 the latest Bundler. Rails 8.1 guides document Zeitwerk autoloading, `config.autoload_lib`, engines and the current configuration defaults. Discover the project's versions rather than assuming these.

## When not to use

- **Active Record associations, indexes, migrations, transactions or locking**: use `rails-data`.
- **Strong parameters, CSRF, authentication, authorization, sessions or uploads**: use `rails-security`.
- **Puma, jobs, cache, assets, deployment or release ordering**: use `rails-operations`.
- **Broad Rails discovery with no structural question**: use `rails`.
- **Generic server layering, API contracts or DDD language**: use `backend`, `backend-architecture` or `software-architecture`; this skill covers the Rails adaptation.
- **Ruby module semantics or gem packaging**: use `ruby` (planned) and note the gap.
- **Frontend component structure**: use `frontend`, `frontend-architecture` or `frontend-components`.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Versions | `Gemfile.lock` for Rails, Ruby, RSpec/Minitest, ViewComponent, dry-rb, Trailblazer, interactor, Pundit, Sidekiq |
| Layout | `app/` subdirectories, `engines/`, `components/`, `lib/`, `packs/`, `config/initializers/` |
| Boundaries | Namespaces, engines mounted in `config/routes.rb`, packwerk or other enforcement tooling |
| Conventions | Existing service/form/query/presenter patterns; naming; base classes; module inclusion |
| Model layer | Model size, concerns, callback count, scopes, `ApplicationRecord` configuration |
| Configuration | `config.load_defaults`, initializers, `Rails.application.config.x`, credentials keys |
| Tests | Test directories, factories/fixtures, request versus unit ratio, parallel setup, system tests |
| Constraints | Team conventions, deployment topology, whether the app is a monolith or a set of engines |
| Acceptance | A named behaviour that should be testable without booting the whole app |

```bash
find app -maxdepth 2 -type d | sort
rg -n "class .*Service|module .*Concern|ActiveSupport::Concern|include .*Concern" app
rg -n "mount .*=>|draw .*do" config/routes.rb
bin/rails runner 'puts Rails.application.config.load_defaults'
```

## Workflow

1. **Name the outcome.** Which behaviour is hard to change or test today? Write it as one sentence with an observable check.
2. **Map the current flow.** Follow one use case across controller, model, callback, service, job and view. Record every boundary it crosses.
3. **Identify the invariant.** Separate domain rules (must always hold) from application orchestration (this use case) from presentation (this response) from infrastructure (this database, mailer, payment).
4. **Choose the smallest structural move.** A private method, a query object, a form object or a single service class may be enough. Reject a pattern whose only benefit is a new folder.
5. **Set dependency direction.** Domain objects should not know about controllers, HTTP, views or the current request. Application services may know the domain and infrastructure; adapters know the framework.
6. **Place configuration deliberately.** Framework defaults in `config/application.rb` and environment files; integration settings in initializers; secrets in credentials; domain constants in the domain, not in `Rails.configuration`.
7. **Preserve compatibility.** Keep the old call site working or change every caller in the same review; do not leave two live paths silently.
8. **Prove testability.** Write a test for the extracted rule that does not boot the full application; keep a request test for the end-to-end path.
9. **Report.** State the boundary chosen, dependencies before/after, tests run and what remains coupled.

## Decision tables

### Service objects versus fat models

| Put it in | When | Costs |
|---|---|---|
| Model | A single-record invariant, validation, scope or small state transition | Callbacks grow; cross-model workflows hide in one class |
| Form object | Validating and coercing request input across several models | Another layer to name; must not duplicate model invariants |
| Service object | A use case that coordinates several models, external services or a transaction | Anemic domain risk; naming sprawl; unclear ownership |
| Query object | A reusable read with joins, scopes and eager loads | Can hide N+1 if it returns relations without loading |
| Policy object | Authorization decisions for a resource and actor | Must be called everywhere; easy to bypass |
| Job | Deferred, retryable work crossing a process boundary | Must be idempotent and serializable |
| Concern | Genuinely shared behaviour across unrelated classes | Hidden coupling; hard to test in isolation |

A pragmatic default: keep invariants on the model, extract orchestration that has more than one collaborator or a non-trivial transaction, and do not create a service for a single `save`.

### Concerns versus plain modules

| Use a concern when | Use a plain module when |
|---|---|
| The module needs `included do` and `class_methods` | Only instance methods are shared |
| It is tied to Active Model lifecycle hooks | It is a pure function or value object |
| Several models genuinely share it | Only one class uses it (keep it private) |
| The name describes a capability, not a layer | The name is `FooHelpers` |

### Engines

Use an engine when a subsystem has its own routes, models, views, tests and possibly its own release cadence, or when a component is reused across apps. Do not use one to avoid a namespace or to make the directory tree look modular. An engine adds a second boot path, its own configuration surface and a migration merge step (`bin/rails railties:install:migrations`).

### Dependency direction

```text
controller / job / mailer  ->  application service  ->  domain model
                                      |                    |
                                      v                    v
                                adapter (db, http)     value objects
```

Rules that keep this honest:

- domain models do not reference `params`, `request`, `session`, `flash` or `render`;
- services accept plain values or domain objects, not controllers;
- adapters are wrapped behind an interface the domain owns when the vendor may change;
- a view or serializer reads domain objects and never triggers writes;
- cross-domain calls go through a named public entry point, not another domain's model internals.

## Configuration layers

| Layer | Owns | Example |
|---|---|---|
| Framework defaults | Behaviour opted into by `load_defaults` | `belongs_to_required_by_default` |
| Application config | App-wide settings | `config.time_zone`, autoload paths |
| Environment config | Per-deploy values | `force_ssl`, log level, cache store |
| Initializers | Integration setup | Stripe client, feature flags |
| Credentials / secrets | Sensitive values | API keys, `secret_key_base` |
| Domain constants | Business values | Tax rates owned by a domain object |

Avoid a global `Rails.configuration.x` grab bag for domain rules; it makes the domain depend on the framework and hard to test.

## Correctness, security and operations

- **Correctness.** One canonical path per behaviour. If a callback and a service both apply the same rule, they will drift. Name transaction boundaries explicitly and keep them out of views.
- **Security.** Authorization is an architectural boundary: every object load goes through a policy or scoped relation. Do not let a controller build an object from unrestricted parameters and then "check" a flag. See `rails-security`.
- **Performance.** Query objects should return a relation with the needed associations declared; a presenter that lazily walks associations is an N+1 boundary. See `rails-data`.
- **Operations.** Structural changes affect boot, eager loading and deploy ordering. An engine with its own migrations changes the release procedure. See `rails-operations`.
- **Testability.** A domain object that takes plain arguments can be unit-tested without Rails. A service that reads `Current.user` cannot. Pass context explicitly when you want a fast test.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Callback chain hides a workflow | One `save` sends mail, updates a counter and calls an API | Extract orchestration; keep invariants; move effects after commit |
| Service explosion | Ten one-method classes that wrap a single model call | Collapse to model methods or one coherent service |
| Anemic domain | Models are attribute bags; all rules live in services | Move invariants back; keep services for orchestration |
| Concern coupling | A module assumes callbacks or attributes of its hosts | Make dependencies explicit or use composition |
| Engine gravity | Everything becomes an engine; boot is slow and migrations fragmented | Keep one app; extract only a real subsystem |
| Cyclic dependency | Two namespaces require each other | Introduce a shared lower-level object or an event boundary |
| Configuration leak | Domain reads `Rails.env` or global config | Inject the value; keep environment checks in adapters |
| Untestable service | Tests must boot HTTP and a session to test a rule | Pass actor/context as arguments; isolate the adapter |

## Verification and completion criteria

```bash
bin/rails zeitwerk:check
bin/rails test test/models test/services   # or bundle exec rspec spec/models spec/services
bin/rails routes
```

Add task-specific evidence:

- a unit test for the extracted rule with no HTTP request;
- a request test proving the old behaviour still works through the controller;
- a dependency check (`rg` for forbidden constants, or the team's packwerk/ rubocop rule);
- a before/after list of callers of any moved method.

Complete when:

- the boundary and its rationale are written down;
- dependency direction is stated and checked;
- the old path is removed or deliberately retained with a reason;
- tests cover the rule and the request path;
- remaining coupling and unrun checks are reported.

## Related first-party skills

- `rails` — family entry, discovery and cross-domain routing.
- `rails-data` — persistence, queries and migrations owned below this boundary.
- `rails-security` — authentication, authorization, parameters and sessions.
- `rails-operations` — jobs, cache, assets and deployment affected by structure.
- `backend`, `backend-architecture`, `backend-business-logic` — generic service layering.
- `software-architecture` — architecture tradeoffs outside Rails.
- `ruby` (planned) — language and module semantics; record the gap.
- `testing`, `testing-unit`, `testing-integration` — broader test strategy.

## External recommendations

None. No verified external skill in `catalog/external-skills.yaml` applies to Rails architecture; official Rails guides plus the first-party skills above are the fallback. Nothing is installed or bundled.

## Sources

- Rails Guides, *Getting Started*, *Active Record Basics*, *Autoloading and Reloading Constants*, *Configuring Rails Applications*, *Testing Rails Applications*, *Command Line Tools* (guide set for Rails 8.1.0). https://guides.rubyonrails.org/ — accessed 2026-12-08.
- Rails API documentation. https://api.rubyonrails.org/ — consulted 2026-12-08.
- RubyGems, `rails` 8.1.4.1 (2026-11-04, Ruby `>= 3.2.0`). https://rubygems.org/gems/rails — accessed 2026-12-08.
- Ruby releases, Ruby 4.0.10 (2026-11-18). https://www.ruby-lang.org/en/downloads/releases/ — accessed 2026-12-08.
- RubyGems, `bundler` 4.1.1 (2026-11-25). https://rubygems.org/gems/bundler — accessed 2026-12-08.

Dated register: [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Boundaries and services](references/boundaries-and-services.md) | Choosing model, form object, service, query or policy and setting dependency direction |
| [Engines and concerns](references/engines-and-concerns.md) | Deciding whether a concern or engine is justified and how to structure it |
| [Failure modes](references/failure-modes.md) | A structural smell needs a diagnosis and a migration path |
| [Sources](references/sources.md) | Confirming the exact version, page or date behind a claim |
