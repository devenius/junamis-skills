# Sources

All pages were opened on 2026-12-08. Versions are upstream anchors, not assumptions about the project.

| Source | URL | Version or anchor | Used for |
|---|---|---|---|
| POSIX.1-2024, Shell Command Language | https://pubs.opengroup.org/onlinepubs/9799919799/utilities/V3_chap02.html | IEEE Std 1003.1-2024, Issue 8 | Quoting, parameters, expansion, here-documents, functions |
| POSIX.1-2024, `xargs` | https://pubs.opengroup.org/onlinepubs/9799919799/utilities/xargs.html | Issue 8 | Argument aggregation and stdin parsing |
| POSIX.1-2024, `find` | https://pubs.opengroup.org/onlinepubs/9799919799/utilities/find.html | Issue 8 | Filename traversal and `-exec ... {} +` |
| GNU Bash manual | https://www.gnu.org/software/bash/manual/ | Manual last updated 2025-07-04 | Arrays, `local`, `[[ ]]`, extensions |
| GNU Bash project page | https://tiswww.case.edu/php/chet/bash/bashtop.html | Current release bash-5.3 | Current version and macOS bash 3.2 reality |
| zsh release notes | https://zsh.sourceforge.io/releases.html | 5.9.2 (2026-07-12) | zsh array and emulation differences |
| fish release notes | https://fishshell.com/docs/current/relnotes.html | 4.9.3 (2026-09-08) | fish is not POSIX syntax |

## Claim-to-source map

- Expansion order and field splitting -> POSIX chapter 2 (2.6).
- `"$@"` versus `"$*"` -> POSIX 2.5.2.
- Parameter expansion forms -> POSIX 2.6.2.
- Command substitution -> POSIX 2.6.3.
- Here-document rules -> POSIX 2.7.4.
- Function definition -> POSIX 2.9.5.
- Bash arrays, `local` and `[[ ]]` -> GNU bash manual; verify against the installed bash major.
- zsh and fish differences -> their release notes and manuals.

## Version caveats

- POSIX.1-2024 is current, but deployed shells may follow Issue 7 or earlier.
- `local` is widely implemented but not required by POSIX; minimal shells may reject it.
- Arrays, `[[ ]]`, substring expansion, process substitution and `pipefail` are shell-specific.
- `xargs -0` and `find -print0` are POSIX.1-2024 but may be missing on older systems.
- Read the installed shell's documentation before relying on a version-specific feature.
- No external skill recommendation applied on this date; no external content was copied.
