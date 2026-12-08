# Rake and RuboCop

## When to load this reference

Load this when designing or reviewing Rake tasks, the default task, lint configuration or autocorrect policy.

## Rake

```ruby
# Rakefile
require "bundler/gem_tasks"
require "rake/testtask"

Rake::TestTask.new(:test) do |t|
  t.libs << "test"
  t.libs << "lib"
  t.test_files = FileList["test/**/*_test.rb"]
  t.warning = true
end

namespace :db do
  desc "Migrate the development database"
  task migrate: :environment do
    sh "bin/rails db:migrate"
  end
end

task default: :test
```

- `task name: [deps] do ... end`; `desc` documents a task for `rake -T`.
- `namespace :n` groups tasks as `n:name`.
- `file "path" => ["dep"] do ... end` runs only when the dependency is newer; `directory` creates a directory.
- `sh "command"` raises on a non-zero exit status, unlike `system`.
- `multitask` runs dependencies in parallel; use only when they are independent.
- Tasks should be idempotent, print what they change, and fail loudly.
- Destructive tasks (`db:drop`, `clean`, deploy) need explicit names and confirmation.
- Keep `task default` useful: test, or a fast aggregate.

## RuboCop

```bash
bundle exec rubocop
bundle exec rubocop path/to/file.rb
bundle exec rubocop --only Style/FrozenStringLiteralComment
bundle exec rubocop -a     # safe autocorrect
bundle exec rubocop -A     # unsafe autocorrect, review every diff
bundle exec rubocop --auto-gen-config
bundle exec rubocop --show-cops
```

Configuration:

```yaml
# .rubocop.yml
require:
  - rubocop-rspec
  - rubocop-performance

inherit_from:
  - .rubocop_todo.yml

AllCops:
  TargetRubyVersion: 3.2
  NewCops: enable
  Exclude:
    - "db/schema.rb"
    - "vendor/**/*"
    - "bin/**/*"

Style/Documentation:
  Enabled: false

Metrics/MethodLength:
  Max: 20
```

- `TargetRubyVersion` must be the project minimum, or RuboCop accepts syntax the project cannot run.
- `inherit_from` layers configuration; `inherit_gem` inherits a gem's shared config. Later files override earlier ones.
- `NewCops: enable` adopts new cops on upgrade; `disable` keeps the build stable. Choose deliberately.
- `--auto-gen-config` writes `.rubocop_todo.yml` capturing existing offences. It is a baseline, not a solution: ratchet it down, do not grow it.
- Disable at the narrowest point with a reason:

```ruby
# rubocop:disable Metrics/AbcSize -- generated parser
def parse(node)
  ...
end
# rubocop:enable Metrics/AbcSize
```

- Departments: `Layout`, `Lint`, `Metrics`, `Naming`, `Style`, `Security`, `Performance`, `Bundler`, `Gemspec`, `RSpec`.
- `Lint` cops catch likely bugs; do not disable them casually.
- `Metrics` cops are heuristics; adjust the limit rather than contorting the code.
- `Style` cops are preferences; the team decides once and stops debating them.

## CI integration

- Run the same command locally and in CI (`bundle exec rubocop`), with the same config and extension gems.
- Fail the build on offences rather than printing them.
- Cache the RuboCop server or the bundle to keep it fast.
- Run tests and lint as separate jobs so a lint failure does not hide a test failure.

## Upgrading RuboCop

1. Update the gem and extensions together.
2. Run without autocorrect and read the new offences.
3. Decide per cop: fix, adjust the limit, or baseline in `.rubocop_todo.yml`.
4. Run `-a`, then review `-A` diffs manually.
5. Commit the config change with the code change.

## Anti-patterns

- A giant `rubocop:disable` at the top of a file.
- Autocorrecting an entire repository in one unreviewable commit.
- `TargetRubyVersion` newer than the deployed Ruby.
- A Rake task that silently ignores a failed shell command.
- A default task that destroys data.
