# Sources

All pages were opened on 2026-12-08. Versions are upstream anchors, not assumptions about the project.

| Source | URL | Version or anchor | Used for |
|---|---|---|---|
| POSIX.1-2024, Shell Command Language | https://pubs.opengroup.org/onlinepubs/9799919799/utilities/V3_chap02.html | IEEE Std 1003.1-2024, Issue 8 | Exit status, pipelines, special parameters, redirection |
| POSIX.1-2024, `xargs` | https://pubs.opengroup.org/onlinepubs/9799919799/utilities/xargs.html | Issue 8; `-0` and `-r` standardized | Argument parsing, exit status, empty input |
| POSIX.1-2024, `find` | https://pubs.opengroup.org/onlinepubs/9799919799/utilities/find.html | Issue 8; `-print0` standardized | Filename traversal, `-exec ... {} +` |
| GNU Bash manual | https://www.gnu.org/software/bash/manual/ | Manual last updated 2025-07-04 | `set -e`, `pipefail`, `PIPESTATUS`, traps, `mktemp`-adjacent behavior |
| GNU Bash project page | https://tiswww.case.edu/php/chet/bash/bashtop.html | Current release bash-5.3 | Current version and macOS bash 3.2 reality |
| zsh release notes | https://zsh.sourceforge.io/releases.html | 5.9.2 (2026-07-12) | zsh `pipestatus`, trap behavior |
| fish release notes | https://fishshell.com/docs/current/relnotes.html | 4.9.3 (2026-09-08) | fish `$pipestatus`, non-POSIX syntax |
| Debian dash tracker | https://tracker.debian.org/pkg/dash | Upstream 0.5.13.6; Debian package 0.5.12-13 | dash rejects `pipefail`; distro lag |

## Claim-to-source map

- Exit status of a pipeline and `$?` -> POSIX chapter 2 (2.9.2 Pipelines, 2.8.2 Exit Status).
- `$!`, `$$`, `$?` -> POSIX 2.5.2 Special Parameters.
- Trap actions -> POSIX 2.11 Traps.
- Asynchronous lists -> POSIX 2.9.3.1.
- `xargs` behavior, `-0`, `-r`, exit codes -> POSIX `xargs`.
- `find -exec ... {} +` -> POSIX `find`.
- `set -e` exceptions, `pipefail`, `PIPESTATUS`, `ERR` -> GNU bash manual.
- zsh and fish pipeline status variables -> their documentation.
- dash's lack of `pipefail` -> dash/POSIX behavior, with version from the Debian tracker.

## Version caveats

- `pipefail`, `PIPESTATUS`, `ERR` traps, `mktemp` flags, `timeout` and `flock` vary by shell and OS.
- `xargs -0`, `xargs -r` and `find -print0` are POSIX.1-2024; older systems may lack them.
- macOS ships bash 3.2 and BSD utilities; Debian uses dash as `/bin/sh`; Alpine uses BusyBox ash.
- Read the installed documentation before relying on a flag or a signal number.
- No external skill recommendation applied on this date; no external content was copied.
