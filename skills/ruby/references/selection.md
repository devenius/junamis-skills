# Selecting Ruby capabilities

## When to load this reference

Load this when a Ruby request is broad, mixed or could belong to more than one child, or when deciding whether a task belongs to this family at all.

## Selection matrix

| Signal in the task | Load | Why |
|---|---|---|
| Method lookup, `include`/`prepend`/`extend`, singleton classes, `self` | `ruby-language` | Object model and dispatch |
| `yield`, `&block`, `Proc.new`, `lambda`, `return`/`break` inside a block | `ruby-language` | Block vs proc vs lambda semantics |
| `method_missing`, `define_method`, `send`, `eval`, DSL design | `ruby-language` | Metaprogramming boundaries |
| `rescue`, `retry`, `ensure`, custom error classes | `ruby-language` | Exception semantics |
| `case/in`, `deconstruct`, pattern matching | `ruby-language` | Language feature, version-gated |
| Frozen string literal, magic comments, string mutation | `ruby-language` | Language-level immutability |
| Threads, GVL, fibers, `Fiber::Scheduler`, Ractors | `ruby-runtime` | Execution model |
| Heap growth, `GC.stat`, memory profiler, fragmentation | `ruby-runtime` | GC and memory |
| YJIT/ZJIT flags, `RubyVM::YJIT.runtime_stats` | `ruby-runtime` | JIT configuration and measurement |
| Native extension build, `extconf.rb`, `mkmf`, ABI | `ruby-runtime` | C extension boundary |
| `stackprof`, `rbspy`, sampling, flame graphs | `ruby-runtime` | Profiling |
| Gemfile groups, `bundle install`, platforms, lockfile | `ruby-tooling` | Dependency resolution |
| gemspec, `gem build`, `gem push`, versioning | `ruby-tooling` | Gem packaging |
| `Rakefile`, tasks, namespaces | `ruby-tooling` | Build automation |
| RSpec or Minitest setup, matchers, mocks, parallel tests | `ruby-tooling` | Test tooling |
| `.rubocop.yml`, cops, autocorrect | `ruby-tooling` | Static analysis and style |
| `.ruby-version`, Docker image, reproducible install | `ruby-tooling` | Environment reproducibility |
| Controllers, Active Record, autoloading, credentials | `rails` / `rails-*` | Framework concern |
| Pipeline, image, rollout, rollback | `devops-*` | Delivery concern |
| Test portfolio, fixtures strategy, browser tests | `testing` / `testing-*` | Test strategy |
| Schema, query plan, transaction isolation | `database-*` | Data concern |

## Worked selections

- "Our Sidekiq worker memory grows until the container is OOM-killed." → `ruby-runtime` (GC/memory), with `devops-deployment` only if the container limit itself is wrong.
- "This module's `included` hook works in one order and not another." → `ruby-language` (method lookup and module callbacks).
- "`bundle install` works locally but fails in CI." → `ruby-tooling` (platform and lockfile), possibly `devops-ci-cd`.
- "Rails request is slow." → start with `rails`; `ruby-runtime` only if the Ruby execution or allocation profile is the cause.
- "Upgrade from Ruby 3.3 to 4.0." → `ruby` family to coordinate, then `ruby-tooling` (Bundler/RubyGems 4), `ruby-language` (removed APIs) and `ruby-runtime` (JIT/GC changes).

## Rules

- One child unless the evidence genuinely spans two. The repository being written in Ruby is not evidence that all children apply.
- Load the family only when the concern is not yet identified. Once it is, go narrow.
- Name the owner of anything outside the selected skill instead of duplicating it.
- When a cross-domain skill is unavailable, say so and record the gap; do not present planned guidance as implemented.

## Anti-patterns

- Loading `ruby-language`, `ruby-runtime` and `ruby-tooling` together "to be safe".
- Using the family for a Rails-specific question that `rails-*` owns.
- Treating `related` entries as transitive dependencies.
- Answering a concurrency question with syntax advice, or a syntax question with GC tuning.
