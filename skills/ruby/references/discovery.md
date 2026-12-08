# Ruby discovery

## When to load this reference

Load this before advising on any Ruby task whose interpreter, implementation, dependency state or platform is not already recorded. Every later claim inherits these facts.

## Record the interpreter, not just the number

```bash
ruby -v
ruby -e 'p [RUBY_VERSION, RUBY_ENGINE, RUBY_ENGINE_VERSION, RUBY_PLATFORM, RUBY_DESCRIPTION]'
ruby -e 'puts RbConfig::CONFIG.values_at("ruby_version", "arch", "host_os", "CC")'
```

- `RUBY_VERSION` is the language version (for example `4.0.10`).
- `RUBY_ENGINE` identifies the implementation: `ruby` (MRI/CRuby), `jruby`, `truffleruby`, `mruby`.
- `RUBY_ENGINE_VERSION` can differ from `RUBY_VERSION` on alternative implementations.
- `RUBY_PLATFORM` encodes OS, architecture and, on MRI, the ABI used for native gems (for example `x86_64-linux`).

Run these through `bundle exec` as well. A shell Ruby and the bundle's Ruby can differ when a version manager or `BUNDLE_GEMFILE` is in play.

## Find the pin

Check, in order, and note conflicts:

1. `.ruby-version` in the project or a parent directory.
2. `.tool-versions` (asdf/mise) or `.ruby-version` managed by rbenv, rvm, chruby or frum.
3. `Gemfile`: the `ruby "..."` directive.
4. `*.gemspec`: `required_ruby_version`.
5. `Gemfile.lock`: the `RUBY VERSION` section.
6. CI configuration, Dockerfile base image and deployment manifest.

A pin is a constraint, not proof of what is running. Report the running version and the pinned version separately.

## Implementation differences that change advice

| Concern | MRI (CRuby) | JRuby | TruffleRuby |
|---|---|---|---|
| Threads | OS threads with a GVL | JVM threads, true parallelism | JVM/GraalVM threading |
| JIT | YJIT (stable), ZJIT (experimental in 4.0) | JVM JIT | GraalVM JIT |
| Ractors | Experimental | Not available | Not available |
| C extensions | Native build | Limited/JVM alternatives | Partial compatibility |
| GC tuning | `GC.*`, env vars | JVM flags | GraalVM flags |

Never promise a Ractor, YJIT or C-extension outcome without checking the implementation.

## Bundler and gem state

```bash
bundle -v
bundle check
bundle platform
bundle config list
gem env
gem list --local | head
```

Read `Gemfile.lock` for resolved versions, platform entries and the `BUNDLED WITH` version. Read `.bundle/config` for local path, without-groups and deployment settings. Note whether gems are vendored or installed in a shared path.

## Version support snapshot (checked 2026-12-08)

| Branch | Status | Latest seen |
|---|---|---|
| 4.0 | Normal maintenance | 4.0.10 (2026-11-18) |
| 3.4 | Normal maintenance | 3.4.13 (2026-11-18) |
| 3.3 | Legacy/security maintenance, EOL expected 2027-03-31 | 3.3.14 (2026-11-18) |
| 3.2 | End of life (2026-04-01) | 3.2.11 |
| 4.1 | Preview | 4.1.0-preview series |

This is orientation only. Always confirm against the installed interpreter and https://www.ruby-lang.org/en/downloads/branches/.

## Minimum evidence to report

- version, engine, engine version and platform;
- pinned versions found and any disagreement;
- Bundler version and lockfile state;
- gem groups and path configuration;
- the exact commands used for tests, lint and build;
- what could not be determined.
