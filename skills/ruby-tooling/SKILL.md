---
name: ruby-tooling
description: "Use for Ruby dependency, packaging and test tooling: Bundler groups and lockfiles, gem packaging and versioning, Rake tasks, RSpec or Minitest setup, RuboCop configuration, and reproducible Ruby environments. A capability of the ruby family; it owns the commands that resolve, build, test and lint Ruby, not the language semantics or the VM."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: ruby
  category: languages
  kind: capability
---

# Ruby tooling

## Purpose and activation

This capability owns the Ruby development loop: how dependencies are resolved and isolated, how a gem is packaged and released, how tasks and tests run, how style is enforced, and how an environment is made reproducible across machines and CI.

Use it to produce a command that another person can run to get the same result, and to distinguish a dependency problem from a test, lint or environment problem.

Activate when:

- `bundle install` or `bundle exec` behaves differently across machines or CI;
- Gemfile groups, platforms, lockfile or Bundler version must be settled;
- a gem is being scaffolded, versioned, built or published;
- Rake tasks or the default task need structure;
- RSpec or Minitest configuration, parallel runs or flakiness are involved;
- RuboCop rules, inheritance or autocorrect must be configured;
- `.ruby-version`, a Docker image or a release pipeline must be reproducible.

## When not to use

- **Object model, blocks, modules, exceptions or syntax:** use `ruby-language`.
- **GVL, threads, GC, YJIT, native-extension crashes or profiling:** use `ruby-runtime`; this capability covers building and installing the extension, not diagnosing its runtime.
- **Rails generators, autoloading or framework test helpers:** use `rails` or `rails-*`.
- **CI/CD pipeline design, image publishing or rollout:** use `devops`, `devops-ci-cd` or `devops-deployment`.
- **Test portfolio strategy across levels:** use `testing`; this capability covers the Ruby runners.
- **Dependency vulnerability policy:** pair with `security-supply-chain`; this capability covers the mechanics.
- **A general refactor or review:** use `software-engineering`.

## Project discovery

| Area | Evidence |
|---|---|
| Ruby | `ruby -v`; `.ruby-version`; `.tool-versions`; Gemfile `ruby`; gemspec `required_ruby_version`. |
| Bundler/RubyGems | `bundle -v`; `gem -v`; `BUNDLED WITH`; `Gemfile.lock` `RUBY VERSION`; `.bundle/config`. |
| Dependencies | `Gemfile`, `Gemfile.lock`, `gemspec`, groups, platforms, git/path sources, vendored path. |
| Build | `Rakefile`, `Rakefile` imports, `*.gemspec`, `bin/`, `exe/`, native extensions. |
| Tests | `spec/` or `test/`; `.rspec`; `spec_helper.rb`; `test_helper.rb`; CI command; current pass/fail. |
| Lint | `.rubocop.yml`, inherited configs, `TargetRubyVersion`, CI job. |
| Environment | Docker base image, CI matrix, deployment mode, cache path, credentials source. |
| Acceptance | A clean install, a green suite, a lint pass, a built gem, or an identical lockfile on two machines. |

At authoring time (2026-12-08) Bundler 4.1.1 is current and requires Ruby 3.2.0+ (and a recent RubyGems). Ruby 4.0.10 bundles Bundler 4; Ruby 3.4.13 and 3.3.14 are also supported branches. RuboCop 1.93.0, RSpec core 3.13.7, Minitest 6.1.0 and Rake 13.4.2 are current. RSpec 4 is in beta. Do not assume these are installed: read the lockfile.

## Workflow

1. **Restate the outcome.** "A new developer runs `bundle install && bundle exec rspec` and gets the same result as CI" or "the gem builds and its version is bumped once."
2. **Discover.** Record Ruby, Bundler, lockfile, groups, platforms, test and lint commands.
3. **Classify.** Dependency resolution, packaging, task running, test runner, lint, or environment reproduction.
4. **Choose the smallest change.** One lockfile edit, one gemspec field, one Rake task, one cop, one runner setting.
5. **Apply with a clean environment in mind.** Check that the change works without a warm cache or a developer's global gems.
6. **Verify.** Run the project's commands; compare lockfiles; run the suite twice with different seeds when order matters.
7. **Report.** State versions, commands, results and what was not run.

## Correctness, security and operations

### Bundler and lockfiles

- `Gemfile` declares intent; `Gemfile.lock` records the exact resolution, platforms and the Bundler version (`BUNDLED WITH`). Commit the lockfile for applications; a gem library normally does not.
- Groups (`:development`, `:test`, `:production`) isolate dependencies. Use `bundle config set --local without 'development:test'` or `BUNDLE_WITHOUT` in production, and verify that the app boots without them.
- Never `bundle update` everything to fix one gem; use `bundle update --conservative <gem>` or edit the constraint.
- `bundle exec` runs in the locked environment. A command that works without it may be using a different gem version.
- Record and lock the Bundler version. `bundle update --bundler` is a deliberate lockfile change.
- Add every platform that CI, Docker and developers use (`bundle lock --add-platform`). A missing platform entry produces a different resolution.
- Enable checksums deliberately (`bundle lock --add-checksums`, with `lockfile_checksums` configuration in the lockfile) when supply-chain integrity matters.
- Audit dependencies with `bundler-audit` or the project's scanner; do not treat a clean lockfile as a security proof.
- Bundler 4.1 added Gemfile `override` and `prune` configuration; verify the exact behaviour in the installed version's docs before using them.

### Gem packaging

- A gemspec is Ruby code: `spec.name`, `spec.version` (from a version file), `spec.summary`/`description`, `spec.authors`, `spec.license`, `spec.required_ruby_version`, `spec.files`, `spec.require_paths`, `spec.bindir`, `spec.executables`, `spec.metadata`, runtime `add_dependency` and development `add_development_dependency`.
- Derive `files` from a source of truth (`git ls-files` or an explicit list). Shipping tests, secrets or `.env` by accident is a packaging bug.
- Runtime dependencies belong in the gemspec; development tools belong in the Gemfile.
- Use semantic versioning and keep a single version constant. `bundle gem <name>` scaffolds the layout, gemspec, Rake tasks and tests.
- Build with `gem build <name>.gemspec`, inspect with `gem specification ./<name>-<version>.gem files` or `tar -tf`, install locally, and push with `gem push`. Never push from an unverified tree.
- Credentials for `gem push` come from a credential store or environment, never the repository. RubyGems supports signed/attested pushes; use them where the project does.

### Rake

- `Rakefile`: `task`, `desc`, `namespace`, dependencies (`task test: :compile`), `file` tasks, `sh`, `multitask`.
- `task default: :test` makes `rake` meaningful.
- Use `Rake::TestTask` (rake/testtask) for Minitest file globs, or `Minitest::TestTask` (minitest/test_task) for generated `test`, `test:cmd`, `test:isolated` and `test:slow` tasks.
- Keep tasks idempotent and print what they change. Destructive tasks need explicit names and confirmation.

### RSpec and Minitest

- RSpec: `rspec --init` creates `.rspec` and `spec/spec_helper.rb`. Use `describe` for the subject, `context` for a state, `it` for one behaviour. `let` is lazy; `let!` runs in `before`. Prefer `instance_double`/`class_double` over bare `double` so the mock verifies the real interface.
- Configure random order and record the seed; reproduce a failure with `--seed N`. Use `--fail-fast` for diagnosis, not CI.
- Keep examples independent: no order-dependent state, no real network, no shared mutable database state without cleanup.
- Minitest: `require "minitest/autorun"`, subclass `Minitest::Test`, name methods `test_*`, use assertions (`assert_equal`, `assert_raises`, `refute`, `assert_includes`), `setup`/`teardown`. `Minitest::Spec` provides `describe`/`it`. Use `parallelize_me!` only when tests are isolated.
- Tag slow or external tests and exclude them by default.
- A flaky test is a defect: capture the seed, the order and the environment.

### RuboCop

- `.rubocop.yml` is layered: `inherit_from`, `inherit_gem`, `require` extensions, then your overrides. Read the effective config with `rubocop --show-cops` or `--config`.
- Set `AllCops: TargetRubyVersion` to the project minimum; set `NewCops: enable` (or pin) deliberately.
- Fix with `rubocop -a` (safe) before `-A` (unsafe autocorrect); review every diff.
- Disable a cop only with a comment and a reason, at the narrowest scope (`# rubocop:disable Style/Foo -- reason`).
- Use `--auto-gen-config` to start from the current state, not to hide debt forever.
- Run the same command in CI and locally; a difference in config or extension set explains most discrepancies.

### Reproducible environments

- Pin Ruby (`.ruby-version`/`.tool-versions`), Bundler (`BUNDLED WITH`) and gems (`Gemfile.lock` with all platforms).
- Pin the container image by tag and digest when possible; install native build dependencies explicitly in the image.
- Use a clean path (`BUNDLE_PATH`) and document cache mounts. `bundle pristine` restores gems from their source.
- Avoid global gem assumptions: the environment should survive `gem uninstall` of anything not in the lockfile.
- Record the exact commands in the README or CI.

Version-dependent advice: Bundler 4 requires Ruby 3.2+; RSpec 4 is beta; Minitest 6 requires Ruby 3.2+; RuboCop's Prism parser engine is experimental in 1.93. Confirm against the installed gems.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Lockfile drift | `git diff Gemfile.lock` after install | Pin Bundler; add missing platforms; commit the intended resolution |
| `bundle exec` not used | A different gem version is activated | Prefix the command; remove conflicting global gems |
| Group leakage | Production boots only with development gems | Install with `without`; boot in a clean environment |
| Native gem build fails | Compiler or headers missing | Install build tools and headers; prefer a platform gem; record the dependency |
| Gem shipped with wrong files | `gem contents` shows tests/secrets | Fix the gemspec `files` source and rebuild |
| Test order dependence | Passes alone, fails in the suite | Find shared state; seed the failure; isolate or reset |
| Flaky test | Nondeterministic failure | Record seed/order; remove time, network and shared state |
| Lint debt blocks CI | Hundreds of offences on first run | Baseline with `--auto-gen-config`; ratchet down; do not disable globally |
| Different Ruby in CI | Syntax or native extension differs | Pin the version in CI; match the developer version |
| Credentials in logs | A token appears in output | Rotate; remove the log; never paste it in the report |

When a gem, Ruby version or toolchain is unavailable, stop and report the blocker with the exact command and error.

## Verification and completion criteria

```bash
ruby -v
bundle -v
bundle check
bundle platform
bundle exec ruby -v
bundle exec rspec
bundle exec rake test
bundle exec rubocop
gem build *.gemspec
rake -T
bundle lock --add-platform <platform>   # only when a platform is missing
```

Complete when:

- Ruby, Bundler and gem versions are recorded;
- the lockfile is intentional, includes the required platforms and is committed for an application;
- the suite passes (or failures are reported) with the recorded commands;
- the lint command passes or its debt is explicitly baselined;
- a gem build succeeds and contains only intended files, when packaging is in scope;
- the environment installs cleanly without global gems;
- remaining risk and unrun checks are listed.

## Related first-party skills

- `ruby` — family entry when the task also spans language or runtime.
- `ruby-language` — when the failure is Ruby semantics, not the runner.
- `ruby-runtime` — when the failure is the VM, GC, JIT or a native extension at run time.
- `software-engineering-dependency-management` — lockfiles, upgrades and vulnerability review method.
- `testing`, `testing-unit`, `testing-integration` — test strategy and level choice.
- `security-supply-chain` — provenance, signing and dependency trust.
- `devops-ci-cd`, `devops-deployment` — pipeline and release mechanics.
- `rails`, `rails-data` — framework-specific generators and database setup.

## External recommendations

None. RubyGems/Bundler guides, the RSpec, Minitest and RuboCop documentation, and the project's own lockfile are the authorities. No external skill is required, bundled or silently applied.

## Sources

- Bundler documentation and command reference (Bundler 4.1 line). Accessed 2026-12-08. https://bundler.io/ and https://guides.rubygems.org/command-reference/bundle/
- Bundler gem versions: 4.1.1 (2026-11-25); Bundler 4.x requires Ruby 3.2.0+. Accessed 2026-12-08. https://rubygems.org/gems/bundler/versions
- RSpec documentation. Accessed 2026-12-08. https://rspec.info/
- Minitest 6.1.0 documentation. Accessed 2026-12-08. https://docs.seattlerb.org/minitest/
- RuboCop 1.93.0 documentation. Accessed 2026-12-08. https://docs.rubocop.org/rubocop/latest/index.html
- Ruby 4.0.0 and 3.4.0 release notes for bundled RubyGems/Bundler and test-library versions. Accessed 2026-12-08. https://www.ruby-lang.org/en/news/2025/12/25/ruby-4-0-0-released/ and https://www.ruby-lang.org/en/news/2024/12/25/ruby-3-4-0-released/
- Ruby maintenance branches. Accessed 2026-12-08. https://www.ruby-lang.org/en/downloads/branches/

## Reference map

| File | Load when |
|---|---|
| [Bundler and environments](references/bundler.md) | Resolving dependencies, groups, platforms, lockfile policy or reproducible installs |
| [Gems and packaging](references/gems-and-packaging.md) | Scaffolding, gemspec fields, building, versioning or publishing |
| [Testing](references/testing.md) | RSpec or Minitest structure, mocks, parallel runs and flaky examples |
| [Rake and RuboCop](references/rake-and-rubocop.md) | Task design, default tasks, cop configuration and autocorrect |
| [Sources](references/sources.md) | Dating a tool version or recording which command was run |
