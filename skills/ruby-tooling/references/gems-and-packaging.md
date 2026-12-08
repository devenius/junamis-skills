# Gems and packaging

## When to load this reference

Load this when creating a gem, editing a gemspec, choosing a version, building, installing or publishing.

## Scaffold

```bash
bundle gem my_gem --test=rspec --linter=rubocop
cd my_gem
```

The generated layout usually contains `lib/my_gem.rb`, `lib/my_gem/version.rb`, `my_gem.gemspec`, `Gemfile`, `Rakefile`, `spec/` and `sig/` or documentation. Adjust to the project's conventions.

## Gemspec anatomy

```ruby
# my_gem.gemspec
require_relative "lib/my_gem/version"

Gem::Specification.new do |spec|
  spec.name          = "my_gem"
  spec.version       = MyGem::VERSION
  spec.authors       = ["Your Name"]
  spec.email         = ["you@example.com"]
  spec.summary       = "One line about the gem"
  spec.description   = "A longer explanation of what the gem does."
  spec.homepage      = "https://example.com/my_gem"
  spec.license       = "MIT"
  spec.required_ruby_version = ">= 3.2"

  spec.metadata["source_code_uri"] = spec.homepage
  spec.metadata["rubygems_mfa_required"] = "true"

  spec.files         = Dir["lib/**/*.rb", "README.md", "LICENSE.txt"]
  spec.require_paths = ["lib"]

  spec.add_dependency "some_runtime_gem", "~> 2.0"
  spec.add_development_dependency "rspec", "~> 3.13"

  spec.bindir        = "exe"
  spec.executables   = spec.files.grep(%r{\Aexe/}) { |f| File.basename(f) }
end
```

- `files` is the packaging contract. Use a deliberate list or `git ls-files`; never ship `spec/`, `.env`, credentials or local caches.
- Runtime gems go in `add_dependency`; developer tools belong in the Gemfile.
- `required_ruby_version` must match the syntax and APIs you actually use.
- Keep one version constant and load it from the gemspec without requiring the whole library (avoid side effects at `gem build` time).
- `metadata` supports links and policy flags; `rubygems_mfa_required` is an accepted key for publishing policy.
- A gem with native code needs `extensions`, `extconf.rb` and a compiler at install time; a precompiled platform gem needs a build matrix.

## Versioning

- Use semantic versioning: major for incompatible API changes, minor for backward-compatible features, patch for fixes.
- Document deprecations before removals.
- `Gem::Version` compares correctly (`"1.10.0" > "1.9.0"`).
- Prereleases (`1.0.0.beta1`) sort before the release; install them explicitly.

## Build, inspect, install

```bash
gem build my_gem.gemspec
gem specification ./my_gem-1.0.0.gem files   # list what will ship
tar -tf my_gem-1.0.0.gem                     # inspect the archive
gem install ./my_gem-1.0.0.gem
ruby -e 'require "my_gem"; puts MyGem::VERSION'
gem unpack my_gem-1.0.0.gem      # inspect the archive
```

Always install the built artifact and require it before publishing. A gem can build yet fail on load.

## Publish

```bash
gem push my_gem-1.0.0.gem
gem yank my_gem -v 1.0.0
```

- Authenticate through a credential store or environment; never commit the API key.
- Use MFA and signed/attested pushes when available.
- Tag the release and keep the changelog in sync.
- Never publish from an unverified working tree; never republish a version (yank instead).

## Rake release tasks

`require "bundler/gem_tasks"` provides `build`, `install` and `release` tasks. `rake release` builds, tags and pushes; inspect its steps before running it, and never run it from a dirty tree.

## Library API conventions

- One top-level module/namespace matching the gem name.
- `require "my_gem"` loads the public entry point; internal files live under it.
- Provide an `Error` base class for the library.
- Avoid monkey-patching core classes.
- Document the public API and keep it smaller than the internals.

## Checklist

- Does the gem install and load from the built artifact?
- Does `gem contents` show only intended files?
- Is `required_ruby_version` honest?
- Are runtime and development dependencies separated?
- Is the version bumped exactly once?
- Is the API key out of the repository?
