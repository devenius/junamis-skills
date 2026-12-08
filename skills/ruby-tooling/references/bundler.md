# Bundler and reproducible environments

## When to load this reference

Load this when dependencies resolve differently across machines, groups leak, platforms are missing, or an environment must be reproduced in CI or a container.

## Mental model

- `Gemfile` is the request: sources, gems, constraints, groups.
- `Gemfile.lock` is the resolution: exact versions, transitive dependencies, platforms and the Bundler version that wrote it.
- `.bundle/config` (or environment variables such as `BUNDLE_PATH`, `BUNDLE_WITHOUT`, `BUNDLE_FROZEN`) is the local execution policy.
- `bundle exec` runs a command with the lockfile's gems activated.

## Everyday commands

```bash
bundle install
bundle check
bundle exec rspec
bundle exec rake test
bundle update --conservative some-gem
bundle outdated
bundle platform
bundle config list
bundle pristine
```

- `bundle install` resolves and installs; it edits the lockfile when the Gemfile changed.
- `bundle check` reports whether the lockfile is satisfied without installing.
- `bundle update GEM` ignores the lockfile for that gem (and its dependencies); `--conservative` limits the movement.
- `bundle pristine` restores installed gems from their cached source, useful after a Ruby upgrade.
- `bundle platform` shows the platform set and the conflicting dependencies if any.

## Groups

```ruby
# Gemfile
source "https://rubygems.org"
ruby "4.0.10"

gem "rails", "~> 8.1"
gem "pg"

group :development, :test do
  gem "rspec"
  gem "rubocop", require: false
end

group :test do
  gem "capybara"
end
```

- `require: false` avoids loading a gem that is only a command-line tool.
- Production install: `bundle config set --local without 'development:test'` then `bundle install`; verify boot without those gems.
- `BUNDLE_WITHOUT` in the environment overrides local config in deployed environments.

## Lockfile policy

- Applications: commit `Gemfile.lock`. It is the reproducible artifact.
- Gem libraries: normally do not commit it, because the gem must work across a range of versions; commit a lockfile only for development reproducibility if the project decides to.
- Review lockfile diffs. A large unexpected diff means a transitive upgrade or a Bundler version change.
- `BUNDLED WITH` pins the Bundler version. Install it explicitly if the machine has another: `gem install bundler -v <version>`.
- `RUBY VERSION` records the Ruby that wrote the lock; a different Ruby may still work but can change platform resolution.
- `PLATFORMS` must include every target (for example `ruby`, `x86_64-linux`, `arm64-darwin`). Add with `bundle lock --add-platform`. A missing platform makes Bundler re-resolve on that machine.

## Deployment and frozen mode

```bash
bundle config set --local deployment true
bundle config set --local frozen true
bundle install
```

Frozen mode fails instead of changing the lockfile; deployment mode installs into a vendored path and implies frozen behaviour. Use them in CI and production so an accidental Gemfile change fails loudly. `bundle install --deployment` is the older form.

## Checksums and integrity

- Bundler can record checksums in the lockfile (`bundle lock --add-checksums`; `lockfile_checksums` configuration). Verify with the installed Bundler's documentation.
- The source URL in the lockfile must be the intended registry; a typo or a proxy changes where gems come from.
- Use a private registry with authentication from the environment, never a token in the Gemfile.
- Audit with `bundler-audit check --update` or the organisation's scanner; treat advisories as input to an upgrade decision.

## Reproducible environment checklist

- Ruby pinned (`.ruby-version`, `.tool-versions`, or the container tag).
- Bundler pinned (`BUNDLED WITH`; install that version).
- All platforms in the lockfile.
- Native build dependencies installed in the image.
- `bundle exec` everywhere.
- Cache keyed by the lockfile hash.
- No reliance on globally installed gems.
- The exact commands recorded.

## Anti-patterns

- Deleting the lockfile to "fix" a conflict.
- Committing `.bundle/config` with a machine-specific path.
- Running a different Bundler than the lock records without noticing.
- Mixing `vendor/bundle` with a system gem path.
- Using `git` sources for a released dependency.
- Leaving development gems enabled in production.
