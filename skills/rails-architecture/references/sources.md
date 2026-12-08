# Sources

Checked on 2026-12-08. The Rails guides move with each release; re-check before quoting a default.

| Source | Version / date | URL | Used for |
|---|---|---|---|
| Rails release announcement | 8.1.4.1 / 8.0.5.2, 2026-11-04 | https://rubyonrails.org/2026/11/4/Rails-8.0.5.2-and-8.1.4.1-have-been-released | Current stable line |
| `rails` gem | 8.1.4.1, Ruby `>= 3.2.0` | https://rubygems.org/gems/rails | Version and Ruby requirement |
| Ruby releases | 4.0.10, 2026-11-18 | https://www.ruby-lang.org/en/downloads/releases/ | Latest stable Ruby |
| `bundler` gem | 4.1.1, 2026-11-25 | https://rubygems.org/gems/bundler | Bundler version |
| Rails Guides | Rails 8.1.0 guide set | https://guides.rubyonrails.org/ | Getting started, Active Record basics, autoloading, configuration, testing, command line |
| Rails API documentation | Current stable | https://api.rubyonrails.org/ | Exact classes and methods |

## Version caveats

- `ActiveSupport::Concern`, engines and Zeitwerk exist across Rails 6-8, but `config.autoload_lib` and some engine defaults are newer; confirm against the app's version.
- Service objects, form objects, query objects and presenters are community patterns, not framework features. The names and shapes here are illustrative, not Rails API.
- Rails 8.1 requires Ruby 3.2+. A project may run an older Ruby with an older Rails.
- The example code is illustrative and was not executed in a Rails application here.
