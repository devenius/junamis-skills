# Ruby tooling sources

## When to load this reference

Load this to date a tool version, check which documentation supports a Bundler, testing or lint claim, or record the commands used.

## Version anchors (checked 2026-12-08)

| Tool | Version | Note |
|---|---|---|
| Ruby | 4.0.10 current stable; 3.4.13 and 3.3.14 supported/legacy | ruby-lang downloads |
| Bundler | 4.1.1 (2026-11-25) | Requires Ruby 3.2.0+ |
| RubyGems | Ships with Bundler 4.1.x | Check `gem -v` |
| RSpec core | 3.13.7 (2026-11-06) | 4.0 is in beta |
| Minitest | 6.1.0 (2026-11-06) | Requires Ruby 3.2+ |
| Rake | 13.4.2 (2026-04-16) | |
| RuboCop | 1.93.0 (2026-11-25) | Prism parser engine experimental |

These are orientation points. Always read `bundle -v`, `gem -v` and `Gemfile.lock` for what a project actually uses.

## Claim-to-source map

| Claim | Primary source |
|---|---|
| Bundler resolves from the Gemfile and records the result in Gemfile.lock | Bundler documentation |
| `bundle exec` activates the lockfile's gems | Bundler command reference |
| Platform entries change resolution | Bundler documentation (`bundle platform`, `bundle lock`) |
| Frozen/deployment mode refuses lockfile changes | Bundler documentation |
| Bundler 4.x requires Ruby 3.2+ | rubygems.org gem metadata |
| RSpec `let` is lazy, `let!` is eager | RSpec documentation |
| Minitest 6 requires Ruby 3.2+ | Minitest documentation / gem metadata |
| RuboCop `-a` is safe and `-A` is unsafe autocorrect | RuboCop documentation |
| `TargetRubyVersion` controls accepted syntax | RuboCop documentation |

## Verification dates

Tool pages were checked on 2026-12-08. Versions move quickly; re-check before asserting a latest version.

## What not to cite

- A remembered gem version instead of `Gemfile.lock` or the gem page.
- A blog post as the Bundler or RuboCop specification.
- RSpec 4 beta behaviour as stable.
- A CI log from another project as the user's result.
- "Latest" without a date.

## Sources

- Bundler documentation. Accessed 2026-12-08. https://bundler.io/
- Bundler command reference. Accessed 2026-12-08. https://guides.rubygems.org/command-reference/bundle/
- Bundler versions (4.1.1, 2026-11-25). Accessed 2026-12-08. https://rubygems.org/gems/bundler/versions
- RSpec documentation. Accessed 2026-12-08. https://rspec.info/
- RSpec core versions (3.13.7, 2026-11-06). Accessed 2026-12-08. https://rubygems.org/gems/rspec-core/versions
- Minitest 6.1.0 documentation. Accessed 2026-12-08. https://docs.seattlerb.org/minitest/
- Minitest versions (6.1.0, 2026-11-06). Accessed 2026-12-08. https://rubygems.org/gems/minitest/versions
- Rake versions (13.4.2, 2026-04-16). Accessed 2026-12-08. https://rubygems.org/gems/rake/versions
- RuboCop 1.93.0 documentation. Accessed 2026-12-08. https://docs.rubocop.org/rubocop/latest/index.html
- RuboCop versions (1.93.0, 2026-11-25). Accessed 2026-12-08. https://rubygems.org/gems/rubocop/versions
- Ruby 4.0.0 release notes: bundled RubyGems/Bundler 4 and default gems. Accessed 2026-12-08. https://www.ruby-lang.org/en/news/2025/12/25/ruby-4-0-0-released/
