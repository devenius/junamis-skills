# Sources

All pages were opened on 2026-12-08. Versions are upstream anchors observed that day, not assumptions about the project or its installed shells.

| Source | URL | Version or anchor | Used for |
|---|---|---|---|
| POSIX.1-2024, Shell Command Language (Chapter 2) | https://pubs.opengroup.org/onlinepubs/9799919799/utilities/V3_chap02.html | IEEE Std 1003.1-2024, Issue 8 | Quoting, expansion order, parameters, portability baseline |
| POSIX.1-2024, `xargs` | https://pubs.opengroup.org/onlinepubs/9799919799/utilities/xargs.html | Issue 8; `-0` and `-r` are now standardized | Pipeline argument handling, portability caveats |
| POSIX.1-2024, `find` | https://pubs.opengroup.org/onlinepubs/9799919799/utilities/find.html | Issue 8; `-print0` is now standardized | Traversing filenames safely |
| GNU Bash manual | https://www.gnu.org/software/bash/manual/ | Manual last updated 2025-07-04 | Bash behavior and extensions |
| GNU Bash project page | https://tiswww.case.edu/php/chet/bash/bashtop.html | Current release bash-5.3 (page last updated 2026-02-24) | Current bash version, distribution reality (macOS bash 3.2) |
| zsh release notes | https://zsh.sourceforge.io/releases.html | 5.9.2 released 2026-07-12 | zsh version and `sh` emulation caveats |
| fish release notes | https://fishshell.com/docs/current/relnotes.html | 4.9.3 released 2026-09-08 | fish version and non-POSIX syntax |
| Debian dash tracker | https://tracker.debian.org/pkg/dash | Upstream 0.5.13.6 available; testing/unstable package 0.5.12-13 | dash version and distro lag |
| dash project page | http://gondor.apana.org.au/~herbert/dash/ | POSIX-compliant `/bin/sh` descendant of ash | dash scope |

## Claim-to-source map

- Expansion order and quoting semantics -> POSIX chapter 2 (2.2 Quoting, 2.6 Word Expansions).
- `"$@"` versus `"$*"` and special parameters -> POSIX 2.5.2.
- `${parameter:-word}` and friends -> POSIX 2.6.2.
- Here-document quoting rules -> POSIX 2.7.4.
- `xargs` input parsing and `-0`/`-r` -> POSIX `xargs` page.
- `find -exec ... {} +` and `-print0` -> POSIX `find` page.
- bash extensions and current release -> GNU bash manual and project page.
- zsh and fish versions -> their release notes.
- dash packaging lag -> Debian tracker.

## Version caveats

- Upstream versions are not installed versions. macOS ships bash 3.2 as `/bin/bash`, many Linux distributions ship bash 5.x, Debian's `/bin/sh` is dash, and Alpine's is BusyBox ash.
- POSIX.1-2024 is the current standard, but shells and systems in production may implement Issue 7 or earlier behavior.
- Shell features and utility flags change across majors; read the installed documentation before relying on one.
- No external skill recommendation was applicable on this date; no external content was copied into this skill.
