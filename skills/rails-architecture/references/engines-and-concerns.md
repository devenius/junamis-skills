# Engines and concerns

Load this when deciding whether modularity is real or cosmetic.

## Concerns

`ActiveSupport::Concern` gives a module two extras over a plain `include`: an `included do ... end` block evaluated in the host class, and `class_methods do ... end` for module-level methods.

```ruby
module Sluggable
  extend ActiveSupport::Concern

  included do
    before_validation :assign_slug
  end

  class_methods do
    def slug_source(attribute)
      define_method(:slug_source_attribute) { attribute }
    end
  end

  private

  def assign_slug
    self.slug ||= send(slug_source_attribute).to_s.parameterize
  end
end
```

Use a concern when:

- the behaviour is genuinely shared by unrelated classes;
- it is tied to the Active Model/Active Record lifecycle;
- the name describes a capability (`Sluggable`), not a layer (`ModelHelpers`).

Avoid a concern when:

- only one class uses it (keep it a private method);
- it assumes attributes, callbacks or constants of its host without declaring them;
- it mixes unrelated behaviours into a grab bag;
- a plain object with composition would be clearer and easier to test.

## Testing a concern

Test it through a host class, using a small anonymous or real model:

```ruby
RSpec.describe Sluggable do
  it "assigns a slug before validation" do
    record = Post.new(title: "Hello World")
    record.valid?
    expect(record.slug).to eq("hello-world")
  end
end
```

If the test needs the whole application, the concern is coupled to more than it admits.

## Engines

A Rails engine is a miniature application: its own `app/`, routes, migrations, initializers and tests. Mountable engines add an isolated namespace.

```bash
rails plugin new components/billing --mountable
```

```ruby
# config/routes.rb
mount Billing::Engine, at: "/billing"
```

Use an engine when:

- the subsystem has its own routes, models, views and test suite;
- it is reused by more than one application or released separately;
- the team owns it independently and needs a hard boundary;
- you want its configuration isolated from the host.

Do not use an engine when:

- you only want a namespace: use a module directory instead;
- the "boundary" still reaches into host models every day;
- the team cannot maintain the extra boot path, gemspec and migration step;
- the goal is fewer files in `app/` rather than a real separation.

## Engine costs

| Cost | Detail |
|---|---|
| Boot | Another railtie, initializer order and eager-load root |
| Migrations | Must be installed into the host: `bin/rails railties:install:migrations` |
| Configuration | Its own `Engine.config` or `config.x` namespace; host overrides |
| Testing | Needs a dummy app or a clearly documented harness |
| Dependency direction | The engine must not depend on host internals; provide a public API |
| Deployment | The host release still runs the engine's migrations and jobs |
| Gemspec | Dependencies must be declared, not inherited accidentally |

## Isolated versus shared

- `isolate_namespace Billing` (called in the engine class) keeps its routes, helpers, tables and jobs under the namespace. It is the default expectation for a mountable engine.
- Shared models from the host should be passed in or accessed through a documented interface, not by reaching into `::User`.
- If the engine needs host authentication, accept an actor object or a configuration hook rather than reading `current_user`.

## Directory shape

```text
components/billing/
  app/controllers/billing/
  app/models/billing/
  app/services/billing/
  app/views/billing/
  config/routes.rb
  db/migrate/
  lib/billing/engine.rb
  lib/billing/version.rb
  test/ or spec/
  billing.gemspec
```

## When to collapse an engine back

If the engine cannot be mounted in a second app, has no independent tests, and its models join host tables directly, it is a namespace with overhead. Move the code into `app/` under the namespace and delete the railtie.

## Verification

```bash
bin/rails zeitwerk:check
bin/rails routes | rg billing
bin/rails railties:install:migrations
bin/rails test components/billing/test   # or the engine's documented command
```

Report the boundary, the public API of the engine, its migration state and whether it is truly reusable or only nominally isolated.
