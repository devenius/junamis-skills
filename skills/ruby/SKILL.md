---
name: ruby
description: "Use for broad or mixed Ruby work: discovering the installed Ruby version, implementation (MRI, JRuby, TruffleRuby) and Bundler state; then selecting ruby-language, ruby-runtime or ruby-tooling and the relevant rails*, testing* or devops* capability. Family entry point; it does not replace its children, a framework skill or general engineering guidance."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: ruby
  category: languages
  kind: language
---

# Ruby

## Purpose and activation

Ruby is a dynamic, object-oriented language whose behaviour depends on much more than the source file: the interpreter and its version, the implementation (MRI/CRuby, JRuby, TruffleRuby, mruby), the gems resolved by Bundler, native extensions compiled for the platform, and the JIT/GC configuration at run time. This family connects those layers and routes a task to the narrowest capability that can answer it.

The outcome is a scoped decision or change that records the Ruby version and implementation, selects the matching child capability, and is verified with the project's own commands (`bundle exec ruby`, `bundle exec rspec`, `bundle exec rake`). Version-dependent claims are gated on discovery, never on memory of a default.

Activate when:

- the task names Ruby but not a specific concern ("review this Ruby service", "make this gem idiomatic");
- several layers interact — a failure that could be language semantics, runtime concurrency or Bundler/gem resolution;
- a new project, gem or service boundary must be chosen;
- a review must separate a language guarantee from a runtime, JIT or deployment assumption;
- the right child or cross-domain skill is not yet obvious.

Deactivate once the task resolves to one concern; load that capability directly instead of carrying the whole family.

## When not to use

- **Object model, blocks/procs/lambdas, modules/mixins, metaprogramming boundaries, pattern matching, exceptions, frozen strings, version-gated syntax:** use `ruby-language`.
- **MRI internals, GVL, threads/fibers/ractors, GC and memory, YJIT, C extensions, profiling:** use `ruby-runtime`.
- **Bundler groups and lockfiles, gem packaging, Rake, RSpec/Minitest, RuboCop, reproducible environments:** use `ruby-tooling`.
- **A Rails application or its conventions:** use `rails`, then `rails-architecture`, `rails-data`, `rails-operations` or `rails-security` as the task requires. This family only supplies the Ruby layer Rails builds on.
- **CI/CD, containers, infrastructure or rollout:** use `devops` or `devops-*`.
- **Test strategy, test data or end-to-end browser testing:** use `testing` or `testing-*`; this family covers Ruby test tooling, not the overall portfolio.
- **A database schema, query plan or transaction boundary:** use `database` or `database-*`.
- **A general refactor, review or delivery decision:** use `software-engineering` or `software-engineering-code-review`.
- **A live incident:** stabilise and roll back with `reliability-*` first.

## Project discovery

Record evidence before recommending anything. Every later claim inherits these facts.

| Area | Evidence to collect |
|---|---|
| Interpreter | `ruby -v`; `ruby -e 'p [RUBY_VERSION, RUBY_ENGINE, RUBY_ENGINE_VERSION, RUBY_PLATFORM, RUBY_DESCRIPTION]'`. |
| Version pin | `.ruby-version`, `.tool-versions`, `.ruby-version` in a parent directory, Gemfile `ruby` directive, gemspec `required_ruby_version`, `Gemfile.lock` `RUBY VERSION`, CI matrix, Docker base image. |
| Implementation | MRI/CRuby (`RUBY_ENGINE == "ruby"`), JRuby (`jruby`), TruffleRuby (`truffleruby`), mruby (`mruby`). Features such as Ractors, YJIT and native C extensions are implementation-specific. |
| Bundler | `bundle -v` or `ruby -e 'require "bundler"; puts Bundler::VERSION'`; `BUNDLED WITH` in `Gemfile.lock`; `bundle platform`; `bundle check`. |
| Gems | `Gemfile`, `Gemfile.lock`, `gemspec`, `.bundle/config`, `BUNDLE_PATH`, `BUNDLE_WITHOUT`, vendored gems, platform-specific lock entries, native extensions. |
| Layout | `lib/`, `bin/`, `exe/`, `spec/` or `test/`, `Rakefile`, `config/`, `app/` (Rails), autoload paths, generated files. |
| Commands | Exact `bundle exec` commands for tests, lint, build and release; which run in CI; the current result on an unmodified tree. |
| Acceptance | The observable guarantee: a failing test, a reproducible `bundle install`, a profile comparison, a request that no longer leaks under the GVL. |

At authoring time (2026-12-08), Ruby 4.0.10 is the current stable release and the 3.4 branch is at 3.4.13; both are in normal maintenance. Ruby 3.3.14 is in security/legacy maintenance (expected end of life 2027-03-31) and Ruby 3.2 is end of life. Ruby 4.1 is in preview. Ruby has no LTS line, so support is per branch. Do not assume any of these is installed: read the pins and lockfile first. Ruby 4.0 changed several core behaviours (Set and Pathname became core classes, `Ractor::Port` replaced `Ractor.yield`/`Ractor#take`, a `Ruby` toplevel module is defined, and ZJIT is experimental); Ruby 3.4 made Prism the default parser and added the `it` block parameter.

## Workflow

1. **Restate the outcome.** One or two sentences: what must be true for the user or operator, and how it will be observed. "The worker must stay bounded under load without leaking threads" is an outcome.
2. **Discover the interpreter and dependency state.** Complete the table. Capture a baseline test/lint run with the project's own `bundle exec` commands before editing.
3. **Classify the problem.** Use the table below. A mixed request is normal at family level; name each class and its owner.
4. **Select the narrowest capability.** Load one child unless the evidence genuinely spans two. Do not load all three because the repository is written in Ruby.
5. **Bound the change.** Apply the smallest change that satisfies the outcome. Keep language, runtime and dependency changes separable so each can be verified.
6. **Verify at the real edge.** Run the project's tests, exercise the affected runtime path, and check dependency resolution in a clean environment when Bundler changed.
7. **Report.** State the interpreter facts, the problem class, the selected child (or fallback), the evidence produced, and what remains unverified.

### Failure-class selection

| Class | Evidence | Capability | Typical deliverable |
|---|---|---|---|
| Language semantics | Method lookup or mixin order is surprising; a block returns from the wrong place; exception handling hides a bug; metaprogramming breaks `respond_to?`; frozen-string mutation | `ruby-language` | Clearer object/module design, explicit block or lambda contract, typed error, regression test |
| Runtime | Threads blocked by the GVL for CPU work; fiber scheduler misuse; ractor sharing errors; heap growth; JIT not helping; native extension crash | `ruby-runtime` | Bounded concurrency model, GC/memory evidence, YJIT measurement, extension build fix, profile |
| Tooling/dependencies | Bundle resolves differently in CI; native gem fails to build; group leakage in production; test or lint command differs | `ruby-tooling` | Reproducible lockfile/platform set, Gemfile group policy, Rake task, RSpec/Minitest setup, RuboCop config |
| Rails application | Request flow, Active Record, autoloading or credentials dominate | `rails` / `rails-*` | Delegate the framework decision; keep the Ruby seam small |
| Delivery | Container, pipeline, release or rollout is the cause | `devops-*` | Delegate the delivery decision; keep the Ruby build inputs explicit |
| General engineering | The defect is process, review or refactoring discipline | `software-engineering` | Hand off; do not invent a Ruby-specific cause |

If a child or cross-domain skill is unavailable, apply this family's method and the closest reference, state which specialist guidance is missing, and do not present the fallback as equivalent.

## Correctness, security and operations

- **Version is evidence, not memory.** Ruby syntax and core APIs are version-gated. Check `RUBY_VERSION` and the project pin before recommending `it`, pattern matching, endless methods, `Data`, `Ractor::Port`, `Set`-as-core or Bundler 4 behaviour.
- **Implementation changes the answer.** MRI has a GVL, YJIT and experimental Ractors; JRuby uses JVM threads; TruffleRuby is a GraalVM implementation. Never present an MRI-only feature as portable Ruby.
- **Rescue narrowly.** `rescue StandardError` (or a specific class) is almost always intended. `rescue Exception` also catches `Interrupt`, `SignalException`, `SystemExit` and `NoMemoryError`; reserve it for a deliberate boundary that re-raises.
- **Do not `eval` untrusted input.** Prefer explicit APIs over `eval`, `instance_eval`, `class_eval`, `send` on user-controlled method names, `Marshal.load` and unsafe YAML loading. Use `public_send` where the method name is data.
- **Treat process execution as an injection boundary.** Pass argument arrays to `system`, `spawn`, `Open3.*` or `IO.popen` rather than building a shell string; never interpolate untrusted data into a command.
- **Lock dependencies deliberately.** Commit `Gemfile.lock` for applications, record the platform set, and keep development/test groups out of production. A gem library normally does not commit its lockfile; an application does.
- **Frozen strings are a correctness and memory choice.** Ruby 3.4+ warns when mutating literals in files without a `frozen_string_literal` comment. Prefer the magic comment or immutable construction; use `+""`/`String.new` when mutation is intended.
- **Measure before optimizing.** Use a sampling profiler and `GC.stat`/`RubyVM::YJIT.runtime_stats` rather than intuition. State whether YJIT was enabled; a benchmark without that fact is not comparable.
- **Protect credentials and destructive operations.** Load secrets from the environment or a credential store, mask them in logs, and confirm before `rm -rf`, `FileUtils.rm_r`, database drops or anything that writes to a shared environment.

Version-dependent advice: `it` (3.4+), Prism default parser (3.4+), `Set`/`Pathname` core classes (4.0), `Ruby` toplevel module (4.0), `Ractor::Port` (4.0), ZJIT (4.0, experimental), modular GC (3.4+), YJIT memory options (3.4+) and Bundler 4 requirements must be confirmed against the installed versions.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Pin and installed version disagree | `ruby -v` differs from `.ruby-version` or `Gemfile.lock` | Install the pinned version or deliberately update the pin; record the change |
| Bundler version mismatch | `BUNDLED WITH` differs from the running Bundler; install re-resolves | `gem install bundler -v <locked>` then `bundle _<version>_ install`; or update the lock deliberately |
| Native extension fails to build | `bundle install` fails in `extconf.rb`/compiler | Install the toolchain and headers for the Ruby/platform; prefer a precompiled platform gem when one exists; record the missing dependency |
| Lockfile platform mismatch | Gem present in the lockfile but missing on the target platform | `bundle lock --add-platform <platform>`; re-resolve and commit the lockfile |
| EOL Ruby | Branch is 3.2 or older, or 3.3 after its EOL date | Plan an upgrade; state the security risk; do not silently backport a fix |
| Implementation feature missing | Ractor/YJIT/native extension unavailable on JRuby or TruffleRuby | Choose a portable design or record the implementation lock-in |
| Wrong child selected | The work drifts into concurrency, dependency or syntax detail | Name the child and hand off; keep the family decision |
| Unverified performance claim | No profile, no GC stats, no YJIT state | Measure first; report `unmeasured` rather than inventing a number |

When a Ruby version, gem, compiler or platform is unavailable, stop and report the blocker with the exact command attempted. Never claim a test, bundle, profile or benchmark passed when it was not executed.

## Verification and completion criteria

Use the project's commands, not substitutes. Distinguish **passed**, **failed** and **not run**.

```bash
ruby -v
ruby -e 'p [RUBY_VERSION, RUBY_ENGINE, RUBY_ENGINE_VERSION, RUBY_PLATFORM]'
bundle -v
bundle check
bundle platform
bundle exec ruby -v
bundle exec rspec        # when the project uses RSpec
bundle exec rake test    # when the project uses Minitest/Rake
bundle exec rubocop      # when the project uses RuboCop
gem env
```

Complete when:

- the interpreter version, implementation, platform and Bundler version are recorded;
- the problem class is named and the selected child (or cross-domain skill) is justified;
- the project's tests and lint pass with the recorded interpreter, or failures are reported;
- runtime work has profile/GC evidence and states whether YJIT was enabled;
- dependency work resolves in a clean environment and the lockfile/platform set is deliberate;
- version-gated advice cites the version that supports it;
- remaining risk and the next check are listed, and no unrun check is reported as passed.

## Related first-party skills

Children are ready and independently selectable; never require all of them.

- `ruby-language` — object model, blocks/procs/lambdas, modules/mixins, metaprogramming boundaries, pattern matching, exceptions, frozen strings and version-gated syntax.
- `ruby-tooling` — Bundler groups and lockfiles, gem packaging, Rake, RSpec/Minitest, RuboCop and reproducible environments.
- `ruby-runtime` — MRI internals, GVL, threads/fibers/ractors, GC and memory, YJIT, C extensions and profiling.
- `rails`, `rails-architecture`, `rails-data`, `rails-operations`, `rails-security` — Rails conventions, structure, persistence, deployment and security.
- `testing`, `testing-unit`, `testing-integration`, `testing-end-to-end` — test strategy and levels; Ruby tooling lives in `ruby-tooling`.
- `devops`, `devops-deployment`, `devops-ci-cd` — pipelines, images, rollout and release mechanics.
- `software-engineering`, `software-engineering-code-review`, `software-engineering-concurrency` — general change, review and concurrency discipline.
- `security`, `security-secrets`, `security-supply-chain` — threat modelling, secret handling and dependency policy.
- `performance`, `performance-profiling` — measurement method beyond Ruby-specific tools.
- `database`, `database-transactions` — schema, queries, isolation and migrations behind Active Record or Sequel.

## External recommendations

None. The Ruby documentation, release notes, RubyGems/Bundler guides and the project's own lockfile are the authorities. No external skill is required, bundled or silently applied.

## Sources

- Ruby releases and download page: current stable 4.0.10 (2026-11-18); 3.4.13 and 3.3.14 also published. Accessed 2026-12-08. https://www.ruby-lang.org/en/downloads/
- Ruby maintenance branches: 4.0 and 3.4 normal, 3.3 legacy/security (EOL expected 2027-03-31), 3.2 EOL, 4.1 preview. Accessed 2026-12-08. https://www.ruby-lang.org/en/downloads/branches/
- Ruby 4.0.0 release notes: Ruby Box, ZJIT, Ractor::Port, Set/Pathname core, `Ruby` module, removed Ractor methods. Posted 2025-12-25. Accessed 2026-12-08. https://www.ruby-lang.org/en/news/2025/12/25/ruby-4-0-0-released/
- Ruby 3.4.0 release notes: `it`, Prism default parser, YJIT memory options, modular GC, frozen-string deprecation. Posted 2024-12-25. Accessed 2026-12-08. https://www.ruby-lang.org/en/news/2024/12/25/ruby-3-4-0-released/
- Ruby 4.0 core and standard library documentation. Accessed 2026-12-08. https://docs.ruby-lang.org/en/4.0/
- Bundler home and CLI documentation entry point (Bundler 4.1 line). Accessed 2026-12-08. https://bundler.io/ and https://guides.rubygems.org/command-reference/bundle/
- RubyGems/Bundler versions: Bundler 4.1.1 (2026-11-25). Accessed 2026-12-08. https://rubygems.org/gems/bundler/versions

## Reference map

| File | Load when |
|---|---|
| [Discovery](references/discovery.md) | Establishing the interpreter, implementation, Bundler and gem state before advising |
| [Selection](references/selection.md) | Choosing among `ruby-language`, `ruby-runtime`, `ruby-tooling` and cross-domain skills |
| [Failure modes](references/failure-modes.md) | Diagnosing version, Bundler, native-extension or implementation mismatches |
| [Sources](references/sources.md) | Checking which page, version or release note supports a claim, or recording discovery evidence |
