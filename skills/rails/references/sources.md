# Sources

Every claim in this skill was checked on 2026-12-08 against the sources below. Re-check versions before relying on a default; the guides change with each Rails release.

| Source | Version / date | URL | Used for |
|---|---|---|---|
| Rails release announcement | Rails 8.0.5.2 and 8.1.4.1, 2026-11-04 | https://rubyonrails.org/2026/11/4/Rails-8.0.5.2-and-8.1.4.1-have-been-released | Current stable line; security fixes; 8.0 support end |
| `rails` gem | 8.1.4.1, 2026-11-04, Ruby `>= 3.2.0` | https://rubygems.org/gems/rails | Installed-version metadata |
| Ruby releases | 4.0.10 (2026-11-18); 3.4.13; 3.3.14 | https://www.ruby-lang.org/en/downloads/releases/ | Latest stable Ruby |
| `bundler` gem | 4.1.1, 2026-11-25, Ruby `>= 3.2.0` | https://rubygems.org/gems/bundler | Bundler version and requirement |
| Rails maintenance policy | Accessed 2026-12-08 | https://rubyonrails.org/maintenance | Supported series |
| Rails Guides | Guide set generated for Rails 8.1.0 | https://guides.rubyonrails.org/ | Structure, routing, configuration, autoloading |
| Rails API documentation | Current stable | https://api.rubyonrails.org/ | Exact class and method behaviour |

## Version caveats

- The guides at `guides.rubyonrails.org` describe the current stable release (8.1.x); an app on 7.x may behave differently for `load_defaults`, asset pipeline, job adapter, composite primary keys and encryption.
- Rails 8.1 requires Ruby 3.2 or newer; do not assume the newest Ruby is installed in the project.
- Bundler 4.x requires Ruby 3.2 or newer; older apps may pin Bundler 2.x.
- The exact `bin/rails` commands depend on the app's binstubs; confirm they exist before quoting them.
- Nothing here was executed against a real Rails application in this authoring environment; commands are documented, not run.
