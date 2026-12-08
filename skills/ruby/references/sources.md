# Ruby family sources

## When to load this reference

Load this when you need to check which official page, version or release note supports a claim, record discovery evidence, or date a version-dependent statement.

## Version anchors (checked 2026-12-08)

| Fact | Value | Source |
|---|---|---|
| Current stable Ruby | 4.0.10, released 2026-11-18 | ruby-lang downloads |
| 3.4 branch | 3.4.13, released 2026-11-18 | ruby-lang downloads |
| 3.3 branch | 3.3.14, released 2026-11-18, legacy/security | ruby-lang branches |
| 3.2 branch | End of life 2026-04-01 | ruby-lang branches |
| 4.1 branch | Preview | ruby-lang branches |
| Ruby support policy | No LTS; per-branch normal → legacy/security → EOL | ruby-lang branches |
| Bundler | 4.1.1, released 2026-11-25 | rubygems.org |
| Bundler 4.x minimum Ruby | 3.2.0 | rubygems.org gem metadata |

These are orientation points, not evidence of what a project has installed. Always run `ruby -v` and read the project's pins and lockfile.

## Claim-to-source map

| Claim | Primary source |
|---|---|
| Ruby has no LTS; each branch moves through maintenance phases | ruby-lang maintenance branches |
| Ruby 4.0 introduces Ruby Box and ZJIT, and `Ractor::Port` | Ruby 4.0.0 release notes |
| `Set` and `Pathname` are core classes in 4.0 | Ruby 4.0.0 release notes |
| A toplevel `Ruby` module is defined in 4.0 | Ruby 4.0.0 release notes |
| ZJIT is experimental and slower than YJIT in 4.0 | Ruby 4.0.0 release notes |
| `it` block parameter and Prism default parser are 3.4 features | Ruby 3.4.0 release notes |
| YJIT memory limit (`--yjit-mem-size`) and modular GC are 3.4 features | Ruby 3.4.0 release notes |
| Mutating a string literal without a frozen-string comment warns in 3.4 | Ruby 3.4.0 release notes |
| Ruby 4.0 bundles RubyGems/Bundler 4 | Ruby 4.0.0 release notes; RubyGems blog |
| GVL serialises Ruby execution while I/O can release it | Ruby documentation; concurrency references in `ruby-runtime` |

## Verification dates

The pages above were opened and checked on 2026-12-08. Release history and branch status were current on that date. Re-check before making a claim about a newer release.

## What not to cite

- Blog posts, conference talks or community benchmarks as proof of a project's behaviour.
- A version number remembered from training rather than observed with `ruby -v` or read from the official page.
- Benchmark or profile numbers from another machine, presented as the user's result.
- Preview-release features presented as stable.
- Rails-specific behaviour as if it were core Ruby.

## Sources

- Ruby downloads and releases. Accessed 2026-12-08. https://www.ruby-lang.org/en/downloads/
- Ruby maintenance branches. Accessed 2026-12-08. https://www.ruby-lang.org/en/downloads/branches/
- Ruby 4.0.0 release notes (2025-12-25). Accessed 2026-12-08. https://www.ruby-lang.org/en/news/2025/12/25/ruby-4-0-0-released/
- Ruby 3.4.0 release notes (2024-12-25). Accessed 2026-12-08. https://www.ruby-lang.org/en/news/2024/12/25/ruby-3-4-0-released/
- Ruby 4.0 documentation. Accessed 2026-12-08. https://docs.ruby-lang.org/en/4.0/
- Bundler documentation. Accessed 2026-12-08. https://bundler.io/
- Bundler 4.1.1 gem page. Accessed 2026-12-08. https://rubygems.org/gems/bundler/versions
