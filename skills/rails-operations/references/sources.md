# Sources

Checked on 2026-12-08. Adapter and gem behaviour changes independently of Rails; re-check the installed versions.

| Source | Version / date | URL | Used for |
|---|---|---|---|
| `rails` gem | 8.1.4.1, 2026-11-04, Ruby `>= 3.2.0` | https://rubygems.org/gems/rails | Framework and Ruby requirement |
| Rails release announcement | 8.1.4.1 / 8.0.5.2, 2026-11-04 | https://rubyonrails.org/2026/11/4/Rails-8.0.5.2-and-8.1.4.1-have-been-released | Current stable line and security fixes |
| Ruby releases | 4.0.10, 2026-11-18 | https://www.ruby-lang.org/en/downloads/releases/ | Latest stable Ruby |
| `bundler` gem | 4.1.1, 2026-11-25 | https://rubygems.org/gems/bundler | Bundler version |
| Rails Guides: Active Job Basics | 8.1.0 guide set | https://guides.rubyonrails.org/active_job_basics.html | Adapters, retries, serialization, Solid Queue |
| Rails Guides: Caching with Rails | 8.1.0 guide set | https://guides.rubyonrails.org/caching_with_rails.html | Stores, fragment caching, key versioning |
| Rails Guides: Asset Pipeline | 8.1.0 guide set | https://guides.rubyonrails.org/asset_pipeline.html | Propshaft, importmap, precompile, manifest |
| Rails Guides: Configuring Rails Applications | 8.1.0 guide set | https://guides.rubyonrails.org/configuring.html | Environment configuration, queue/cache settings |
| Rails Guides: Testing Rails Applications | 8.1.0 guide set | https://guides.rubyonrails.org/testing.html | Test database and system tests |
| Rails Guides: Command Line Tools | 8.1.0 guide set | https://guides.rubyonrails.org/command_line.html | `bin/rails`, `RAILS_MAX_THREADS`, Puma, assets |
| Rails Guides: Getting Started | 8.1.0 guide set | https://guides.rubyonrails.org/getting_started.html | Default stack, Kamal/Thruster, health route |
| Rails API documentation | Current stable | https://api.rubyonrails.org/ | Exact configuration and job APIs |

## Version caveats

- Puma, Sidekiq, Solid Queue, Good Job and Redis versions come from the project's lockfile; no versions are asserted here.
- Rails 8 defaults (Propshaft, importmap, Solid Queue/Cache/Cable, Kamal, Thruster) do not apply to a Rails 6/7 app, which may use Sprockets, webpacker, Sidekiq and a different deploy tool.
- `Rails.application.config.active_job.queue_adapter` and `cache_store` are the authority, not the guide's example.
- The health route path is project-specific; confirm it in `config/routes.rb`.
- Commands here were documented, not executed against a running Rails deployment in this authoring environment.
