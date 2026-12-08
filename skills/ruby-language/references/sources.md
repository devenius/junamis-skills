# Ruby language sources

## When to load this reference

Load this to date a version-dependent statement, check which official page supports a semantic claim, or record what was verified.

## Version anchors (checked 2026-12-08)

| Fact | Value | Source |
|---|---|---|
| Current stable Ruby | 4.0.10 (2026-11-18) | ruby-lang downloads |
| Supported branches | 4.0 and 3.4 normal; 3.3 legacy/security (EOL expected 2027-03-31); 3.2 EOL | ruby-lang branches |
| Documentation version | Ruby 4.0 | docs.ruby-lang.org/en/4.0 |
| `it` block parameter | Ruby 3.4 | Ruby 3.4 release notes |
| Prism default parser | Ruby 3.4 | Ruby 3.4 release notes |
| `Data.define` | Ruby 3.2 | Ruby 4.0 / core docs |
| `Set` and `Pathname` core | Ruby 4.0 | Ruby 4.0 release notes |
| `Ractor::Port` | Ruby 4.0 | Ruby 4.0 release notes |

Always confirm against the project's minimum version and the installed interpreter.

## Claim-to-source map

| Claim | Primary source |
|---|---|
| Method lookup follows singleton, prepended, class, included, superclass | Ruby 4.0 core documentation (`Module#ancestors`, `Module#include`) |
| `Data` objects are immutable value objects | Ruby core documentation (`Data`) |
| `it` is an implicit single block parameter since 3.4 | Ruby 3.4 release notes |
| Mutating a literal without the frozen-string comment warns since 3.4 | Ruby 3.4 release notes |
| `Set` is a core class in 4.0 | Ruby 4.0 release notes |
| `Ractor.yield` and `Ractor#take` were removed in 4.0 | Ruby 4.0 release notes |
| `*nil` no longer calls `nil.to_a` in 4.0 | Ruby 4.0 release notes |
| `Exception` is the root; `StandardError` is the usual rescue target | Ruby core documentation (`Exception`) |
| `ensure` runs on every exit path | Ruby core documentation (`Kernel#raise`, exceptions reference) |

## Verification dates

All pages in this skill were opened and checked on 2026-12-08. Re-check before claiming behaviour for a newer release or a different engine.

## What not to cite

- A syntax feature remembered from training without checking `RUBY_VERSION`.
- Rails behaviour as core Ruby.
- A blog post as the specification for method lookup or exception semantics.
- A version number as proof of what the user has installed.
- Preview-branch features as stable.

## Sources

- Ruby 4.0 core and standard library documentation. Accessed 2026-12-08. https://docs.ruby-lang.org/en/4.0/
- Ruby 4.0.0 release notes (2025-12-25). Accessed 2026-12-08. https://www.ruby-lang.org/en/news/2025/12/25/ruby-4-0-0-released/
- Ruby 3.4.0 release notes (2024-12-25). Accessed 2026-12-08. https://www.ruby-lang.org/en/news/2024/12/25/ruby-3-4-0-released/
- Ruby maintenance branches. Accessed 2026-12-08. https://www.ruby-lang.org/en/downloads/branches/
- Ruby downloads and releases. Accessed 2026-12-08. https://www.ruby-lang.org/en/downloads/
