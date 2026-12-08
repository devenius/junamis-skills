# Shell selection and discovery

## Discovery order

1. **Read the shebang.** `#!/bin/sh`, `#!/usr/bin/env bash`, `#!/bin/zsh`, or none at all.
2. **Read the caller.** A cron entry, systemd unit, Makefile, Dockerfile `ENTRYPOINT`, CI step or interactive terminal determines the environment more than the shebang does.
3. **Identify the binary.** `command -v sh` plus `ls -l /bin/sh` shows the chain; follow symlinks with `readlink` where available.
4. **Read the version.** Use shell-specific variables rather than parsing `--version`, which not every shell supports.
5. **Check the utilities.** GNU, BSD, BusyBox and Solaris differ; `sed --version` does not work everywhere, so probe behavior.
6. **Check the constraints.** Locale, `umask`, writable directories, network access, approval for destructive actions.

## Version probes

```sh
printf 'SHELL=%s\n' "${SHELL-}"
printf 'argv0=%s pid=%s\n' "$0" "$$"
command -v sh bash dash zsh fish ksh busybox || true
ls -l /bin/sh 2>/dev/null || true

[ -n "${BASH_VERSION-}" ]   && printf 'bash %s\n' "$BASH_VERSION"
[ -n "${ZSH_VERSION-}" ]    && printf 'zsh %s\n' "$ZSH_VERSION"
[ -n "${FISH_VERSION-}" ]   && printf 'fish %s\n' "$FISH_VERSION"
[ -n "${KSH_VERSION-}" ]    && printf 'ksh %s\n' "$KSH_VERSION"
```

Note that the last test's status can be non-zero; in a real script use `if`, not a bare `&&` chain, when the line is the last command.

`$SHELL` is the user's login shell, not necessarily the shell running the script. `$0` is the script name in a script, but the shell name in `sh -c`.

## Choosing the shell

| Constraint | Choice |
|---|---|
| Must run on unknown Unix, containers, embedded | POSIX `sh` |
| Team controls hosts and needs arrays or `[[ ]]` | bash, with a minimum major stated |
| Interactive configuration only | zsh or fish, in their own syntax |
| Windows native | PowerShell is a different language; Git Bash/WSL gives bash |
| Complex data or error handling | Move to `python` or `nodejs` instead of forcing shell |

## `/bin/sh` variants

- **dash** - fast and strict; fails early on bashisms. Excellent portability canary.
- **BusyBox ash** - common in Alpine and embedded images; applet set varies by build.
- **bash --posix / bash as sh** - permissive; a script can pass here and still fail on dash.
- **zsh --emulate sh** - closer to POSIX than native zsh but not identical.
- **fish** - not POSIX and not bash-compatible; do not use it for `sh` scripts.

Test on the strictest shell you must support. A green run under bash is weak evidence.

## Family selection

- Broad or unclear shell task, portability question, interpreter choice: `shell` (this skill).
- Language mechanics: `shell-scripting`.
- Processes, pipelines, traps, temp files, destructive operations: `shell-operations`.
- OS administration: `linux`.
- Deployment or pipeline structure: `devops-deployment`, `devops-ci-cd`.
- Application logic in a real language: `python`, `nodejs`.

Load the family entry only when the task is broad; otherwise load the one child that owns the work.
