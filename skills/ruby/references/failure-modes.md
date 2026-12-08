# Ruby family failure modes

## When to load this reference

Load this when a Ruby setup, bundle, native extension or implementation mismatch is suspected, or when a task is blocked and you need a diagnostic path.

## Environment and version

| Symptom | Likely cause | Diagnosis | Recovery |
|---|---|---|---|
| `Your Ruby version is X, but your Gemfile specified Y` | Pin and running interpreter disagree | `ruby -v`; Gemfile `ruby` line; `.ruby-version` | Install the pinned version, or deliberately change the pin and lockfile together |
| `rbenv: version 'X' is not installed` | Version manager has no such build | `rbenv versions`; `ruby-build --definitions` | Install it, or select an installed version |
| Unknown syntax error in a new file | Code uses a feature newer than the interpreter | `ruby -c file.rb`; compare feature to `RUBY_VERSION` | Upgrade Ruby or rewrite with an older construct |
| Behaviour differs on JRuby/TruffleRuby | Implementation-specific feature | `RUBY_ENGINE`; check Ractor/YJIT/native extension support | Use a portable design or record the lock-in |

## Bundler and gems

| Symptom | Likely cause | Diagnosis | Recovery |
|---|---|---|---|
| `Could not find gem 'X'` | Missing source, platform or group | `bundle check`; `bundle platform`; `Gemfile.lock` | `bundle install`; add the platform with `bundle lock --add-platform` |
| `You have already activated X, but your Gemfile requires Y` | Running a command outside `bundle exec` | `which ruby`; `gem list X` | Prefix with `bundle exec`; remove the conflicting global gem if appropriate |
| `Bundler could not find compatible versions` | Conflicting constraints | Read the full conflict tree; `bundle update --conservative X` | Relax or align constraints; do not delete the lockfile blindly |
| Lockfile changes on every machine | Platform or Bundler version not pinned | `BUNDLED WITH`; `bundle platform`; diff lockfile | Pin Bundler, commit all platform entries, freeze in CI |
| `Gem::LoadError` for a default gem | A bundled/default gem was promoted or removed | `gem list`; release notes | Add the gem explicitly (for example `ostruct`, `benchmark`, `logger` in recent Rubies) |

## Native extensions

| Symptom | Likely cause | Diagnosis | Recovery |
|---|---|---|---|
| `An error occurred while installing X` | Missing compiler, headers or library | Scroll to the `extconf.rb`/`mkmf` output; `ruby -e 'puts RbConfig::CONFIG["CC"]'` | Install build tools and system headers; prefer a precompiled platform gem |
| `ruby.h: No such file` | Ruby development headers absent | `ruby -e 'puts RbConfig::CONFIG["rubyhdrdir"]'` | Install the Ruby dev package or use a distribution with headers |
| `undefined symbol` at require time | Extension built against a different Ruby ABI | `bundle pristine`; compare `RUBY_PLATFORM` | Reinstall gems after upgrading Ruby; remove stale build dirs |
| Long compile on every install | No precompiled gem for the platform | `gem list --remote X`; platform entries | Use a platform gem or cache the build in CI/Docker |

## Runtime

| Symptom | Likely cause | Diagnosis | Recovery |
|---|---|---|---|
| CPU-bound threads do not scale | GVL serialises Ruby execution | Measure wall time and CPU; try processes | Use processes or a Ractor experiment; keep I/O work threaded |
| Memory grows without bound | Retained references, symbol/string churn, cache growth | `GC.stat`; `ObjectSpace.count_objects`; heap dump | Fix retention; bound caches; tune only after evidence |
| `can't modify frozen String` | Literal or explicitly frozen string mutated | Backtrace; `str.frozen?` | Build a new string, use `+""`/`String.new`, or remove the freeze deliberately |
| Ractor error about non-shareable object | Object crosses a Ractor boundary | Read the exact message; identify the object | Freeze/make shareable, copy, or do not use Ractors for this work |
| YJIT enabled but no speedup | Workload is I/O-bound or JIT warm-up dominates | `RubyVM::YJIT.runtime_stats`; compare with `--yjit` and without | Measure the right workload; do not claim a win without both runs |

## Process failures

| Symptom | Likely cause | Recovery |
|---|---|---|
| Tests pass locally, fail in CI | Different Ruby, Bundler, platform, seed or timezone | Record both environments; pin versions; run the same command |
| A shared environment changed | Deployment or data mutation without approval | Stop; restore from backup or roll back; ask before retrying |
| Credentials leaked in output | Logging or error message includes a secret | Rotate the secret; remove the log line; do not paste it in the report |

## Reporting a blocker

State the exact command, its output, the recorded versions and what you could not determine. Do not claim a check passed, a gem installed, or a runtime path worked if it was not executed.
