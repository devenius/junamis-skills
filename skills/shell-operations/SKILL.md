---
name: shell-operations
description: "Make shell automation safe to operate: use set -euo pipefail and traps with their real limits, propagate exit codes, handle signals, inspect pipelines and process groups, pass filenames through xargs correctly, create private temp files, and guard destructive commands with dry runs. Use when a script must fail loudly, clean up, or touch processes and the filesystem. Defers language mechanics to shell-scripting."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: shell
  category: languages
  kind: capability
---

# Shell operations

A script that works once is not the same as a script that is safe to run. Operations work is about what happens when a command fails halfway, a pipeline hides an error, a signal arrives during cleanup, a filename starts with a dash, or a variable is empty at the moment of `rm -rf`. Make failure loud, cleanup reliable, and destructive actions boring.

## Purpose and activation

Activate when the task is to:

- add or debug `set -e`, `set -u` or `set -o pipefail`, including why an error was not caught;
- design traps for `EXIT`, `INT`, `TERM` or `HUP`, or fix cleanup that does not run;
- interpret exit codes, distinguish `126`/`127`/`128+N`, or map a signal to a status;
- manage background jobs, `wait`, `kill`, process groups or a lock;
- feed arbitrary filenames to `xargs` or `find -exec` safely;
- create and clean up temporary files or directories without a symlink or race hazard;
- add a dry-run mode or make an operation idempotent;
- review a destructive command before it runs.

Outcome: a script whose failures are visible, whose cleanup runs, whose destructive targets are validated, and whose behavior was demonstrated in a throwaway environment.

## When not to use

- The task is quoting, variables, arrays, loops, functions, here-documents or shell selection - use `shell-scripting` or `shell`.
- The task is OS administration, service management or permissions - use `linux`.
- The task is a deployment, rollout or CI pipeline contract - use `devops-deployment` or `devops-ci-cd`; this skill covers the shell mechanics inside it.
- The task is application data processing - use `python` or `nodejs`.

## Project discovery

Establish these before changing failure behavior:

1. **Interpreter and version.** `sh` may be dash, ash, bash or ksh. `pipefail`, `ERR`, `PIPESTATUS` and `local` differ.
2. **Current error policy.** Is `set -e` set? Are statuses checked? Is there an existing trap? Does the script continue on purpose?
3. **Callers.** CI, cron, systemd, a Makefile or a human; what exit code do they interpret as success?
4. **Side effects.** Files written, services restarted, data deleted, network calls, locks, partial state on failure.
5. **Concurrency and recovery.** Can two copies run at once? Is there a lock, a backup, a rollback, an idempotent re-run?
6. **Acceptance.** The exact command and environment that proves the behavior.

```sh
head -n 1 script.sh
grep -nE 'set -|trap |mktemp|rm -|xargs|kill|wait' script.sh || true
sh -n script.sh && printf 'syntax ok\n'
```

## Workflow

1. **Name the operation and its blast radius.** Read, create, modify, delete, signal, or deploy. Write down what is irreplaceable.
2. **Capture a baseline.** Run the read-only or listing form; record current files, processes or state.
3. **Make failure explicit.** Prefer checked commands over global flags; add `set -u` and a guarded `pipefail` when supported.
4. **Add cleanup before the work.** Create the temp dir, set the trap, then act. Cleanup must be idempotent and safe when the work never started.
5. **Add a dry run.** Print the exact commands and targets in a stable, quoted form; the real path executes the same list.
6. **Validate destructive inputs.** Resolve the path, reject empty/root/home/unexpected prefixes, require confirmation for production.
7. **Handle processes deliberately.** Record PIDs, `wait` for them, forward signals, avoid killing a process group you do not own.
8. **Test in a throwaway directory** for success, mid-way failure, SIGINT and a re-run, then report what was run and what remains unverified.

### `set -euo pipefail`

```bash
set -eu
if (set -o pipefail) 2>/dev/null; then set -o pipefail; fi
```

- `set -e` exits on an unchecked failing command, with many exceptions: commands in `if`/`while`/`until` conditions, `&&`/`||` lists except the last command, `!` negations, and non-final pipeline elements without `pipefail`. Functions and subshells inherit these rules. Do not rely on it as the only error handling.
- `set -u` errors on unset variables. Use `"${var:-}"` for optional values and `"${1:-}"` for optional positional parameters. Older bash versions treat `"$@"` with no arguments as unset under `-u`.
- `set -o pipefail` is a bash/ksh/zsh extension, not POSIX; dash rejects it. It makes a pipeline return the last non-zero status, which is useful but exposes SIGPIPE (`141`) when a consumer such as `head` exits early.
- `set -e` does not make `cmd | tee log` fail on `cmd` without `pipefail`, and `pipefail` may make an expected `grep` no-match abort the script.

### Exit codes

`0` is success; `1` a general failure (often no `grep`/`diff` match); `2` usage or builtin misuse; `126` found but not executable; `127` not found; `128+N` killed by signal N (`130` SIGINT, `143` SIGTERM). `exit N` keeps the low 8 bits, so `256` becomes `0`. Propagate a captured status with `exit "$status"`; do not let a cleanup trap return `0` after a failure.

### Traps and signals

```bash
tmp=
cleanup() { status=$?; [ -z "$tmp" ] || rm -rf -- "$tmp"; exit "$status"; }
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
tmp=$(mktemp -d)
```

- `EXIT` is bash/ksh/zsh-friendly; POSIX `sh` uses `trap cleanup 0`. `trap` cannot catch `SIGKILL` or `SIGSTOP`.
- A trap runs after the current foreground command finishes; a long child can delay cleanup.
- The trap's `$?` is the status at entry; save it before running other commands.
- Trapping INT/TERM without re-raising or exiting can make a script ignore Ctrl-C. Traps set in a subshell do not affect the parent.

### Pipelines and process groups

- Every pipeline element usually runs in a subshell; `cmd | while read ...` loses assignments.
- POSIX gives `$?` for the last element only: bash has `PIPESTATUS`, zsh `pipestatus`, fish `$pipestatus`.
- `yes | head -n 1` gives `yes` SIGPIPE; with `pipefail` the pipeline reports 141.
- Background jobs: `cmd &` sets `$!`; `wait "$pid"` returns its status; `wait` with no arguments waits for all children. `kill -0 "$pid"` tests existence, but PIDs can be reused.
- `kill -- -"$pgid"` signals a whole process group. Do this only for a group you created; it can kill your shell or unrelated jobs.

### `xargs` and filename lists

```sh
find . -type f -exec chmod 0644 -- {} +
printf '%s\0' "$@" | xargs -0 -r -- command
```

- Plain `xargs` splits on blanks and interprets quotes and backslashes; a filename with a space or quote breaks it.
- `-0` with NUL-delimited input (`find -print0`, `printf '%s\0'`) is the safe pair. Both `-0` and `-r` are POSIX.1-2024; older systems may lack them, and without `-r` an empty input still runs the command once.
- Prefer `find ... -exec cmd {} +` when `find` already produces the list: it is POSIX and avoids the extra quoting layer.

### Temporary files

```sh
umask 077
tmp=$(mktemp -d) || exit 1
trap 'rm -rf -- "${tmp:?}"' 0 1 2 15
work="$tmp/work"
```

- Use `mktemp`, not `/tmp/name.$$`, which is predictable and race-prone. `mktemp` is widely available but not part of POSIX; provide a checked fallback only if necessary.
- Set `umask 077` before creating anything private, and respect `TMPDIR` when appropriate.
- Clean up on every exit path, with `${tmp:?}` so an empty value cannot delete `/` or the current directory. Never clean a directory you did not create.

### Safe destructive commands

```sh
target=${TARGET:?TARGET is required}
case $target in /|"$HOME"|"") printf 'refusing: %s\n' "$target" >&2; exit 2 ;; esac
resolved=$(cd -- "$target" 2>/dev/null && pwd -P) || { printf 'missing: %s\n' "$target" >&2; exit 2; }
printf 'would remove: %s\n' "$resolved"
[ "${CONFIRM:-0}" = 1 ] || exit 1
rm -rf -- "$resolved"
```

- Quote, use `--`, and never `rm -rf "$dir/"` or `rm -rf $dir/*` with an unvalidated variable.
- Resolve symlinks and check the real path; refuse `/`, an empty value, `$HOME`, a mount point or a path outside the expected prefix.
- Prefer quarantine over immediate deletion when recovery matters. Dry-run first, then require explicit confirmation for production or shared data; `rm -i` is not a safety mechanism in scripts.

### Dry run and idempotency

```sh
run() {
  if [ "${DRY_RUN:-0}" = 1 ]; then
    printf 'would run:'; printf ' <%s>' "$@"; printf '\n'
  else "$@"; fi
}
```

- Use the same code path for the plan and the execution; print with `printf '<%s>'`, not `eval`.
- Make actions idempotent: `mkdir -p`, check-before-create, atomic `mv`, lock or marker files with a clear owner.
- A re-run should either be a no-op or converge to the same state; test it.

## Correctness, security and operations

- Treat all path and argument input as untrusted, even from a config file or an "internal" service.
- Secrets: no tokens on argv, in logs, in `set -x` trace output or in world-readable temp files.
- Run destructive tests against a disposable directory, container or fixture, never production or shared staging.
- Capture stderr and status; do not hide failure with `|| true` unless it is genuinely expected and documented.
- Version-dependent: `pipefail`, `PIPESTATUS`, `ERR`, `mktemp` flags, `xargs -0/-r`, `find -print0`, `timeout` and `flock` vary by shell and OS.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| `set -e` did not fire | Command in a condition or `&&` list | Check status explicitly; test the exact line |
| `pipefail` aborts on SIGPIPE | Status 141 from `head`/`grep -q` | Restructure the pipeline or handle 141 |
| Expected non-zero treated as fatal | `grep` no match, `diff` differences | Wrap in `if`, capture status |
| Cleanup did not run | Early `exec`, SIGKILL, trap overwritten | Avoid `exec` before cleanup; use one EXIT trap; accept SIGKILL limits |
| Trap clobbered status | `trap 'rm ...' EXIT` returns 0 | Save `$?` and `exit "$status"` |
| Subshell lost state | `cmd \| while read` | Redirect input instead |
| `xargs` mangled filenames | Spaces, quotes, newlines | Use `-0` with NUL input or `find -exec {} +` |
| Temp dir leaked or deleted wrongly | Leftovers, empty variable | `mktemp -d`, `umask 077`, guarded trap |
| `rm -rf` hit the wrong path | Symlink, empty var, trailing slash | Resolve, validate, refuse, dry-run, confirm |
| Lock held after crash | Stale lock file | PID check, `flock` where available, documented stale policy |

Report blocked work as blocked: name the missing shell feature, permission or environment, and do not claim a run happened.

## Verification and completion criteria

- Syntax: `sh -n script.sh`, `bash -n script.sh`; lint with `shellcheck -s sh script.sh` where available.
- Failure injection: make a middle command fail (`false`), send SIGINT, remove a dependency, and confirm the status and cleanup.
- Dry run: inspect every printed target and compare with expectations; run the destructive path in a disposable directory with a sentinel file that must survive.
- Idempotency: run twice, compare state; test filenames with spaces, newline, leading dash and glob characters.
- Process test: start a child, confirm `wait` returns its status, confirm no orphan remains.

Complete when:

- the error policy is explicit and its exceptions are understood, not merely `set -e` added;
- cleanup runs on success, failure and the catchable signals, and preserves the exit status;
- pipeline status is handled deliberately and `pipefail` is guarded where unsupported;
- filenames pass through `xargs`/`find` without re-parsing;
- every destructive action has a validated target, a dry run and a confirmation gate;
- the behavior was demonstrated (success, failure, interrupt, re-run) or the untested path is reported, and no secret appears in argv, logs or trace output.

## Related first-party skills

- `shell` - interpreter discovery and portability model; load when the shell or platform is uncertain.
- `shell-scripting` - quoting, parameters, loops, functions and here-documents used by the operations code.
- `linux` - process, permission, signal and filesystem behavior of the host.
- `software-engineering` - change safety, review and approval practice for risky operations.
- `devops-deployment`, `devops-ci-cd` - when the operation is part of a deployment or pipeline.

## External recommendations

None. No entry in `catalog/external-skills.yaml` applies to shell operations as of 2026-12-08, and nothing is bundled. First-party fallback: this skill, `shell-scripting` and the official shell and POSIX documentation.

## Sources

- The Open Group / IEEE, POSIX.1-2024 (IEEE Std 1003.1-2024), *Shell Command Language* (opened 2026-12-08): https://pubs.opengroup.org/onlinepubs/9799919799/utilities/V3_chap02.html
- POSIX.1-2024, `xargs` and `find` (opened 2026-12-08): https://pubs.opengroup.org/onlinepubs/9799919799/utilities/xargs.html and https://pubs.opengroup.org/onlinepubs/9799919799/utilities/find.html
- GNU Project, *GNU Bash manual*, current release bash 5.3, manual last updated 2025-07-04 (opened 2026-12-08): https://www.gnu.org/software/bash/manual/
- zsh 5.9.2 release notes (2026-07-12) and fish 4.9.3 release notes (2026-09-08), opened 2026-12-08: https://zsh.sourceforge.io/releases.html and https://fishshell.com/docs/current/relnotes.html

Version caveat: `pipefail`, `PIPESTATUS`, `ERR`, `mktemp`, `xargs -0/-r`, `find -print0`, `timeout` and `flock` differ by shell, OS and version; verify on the target before depending on them.

## Reference map

- `references/script-safety.md` - `set -e` semantics, traps, exit codes, signals and status preservation. Load when a script must fail safely or clean up.
- `references/pipelines-and-processes.md` - pipeline status, subshells, background jobs, `wait`, `kill`, process groups and `xargs`. Load when processes or pipelines are involved.
- `references/filesystem-and-temp.md` - temp directories, filename edges, `find`/`xargs`, dry runs and guarded deletion. Load before touching the filesystem.
- `references/failure-modes.md` - operational failure patterns, diagnostics and recovery. Load when a script partially ran or behaved differently under failure.
- `references/sources.md` - verified pages, versions and claim mapping. Load when a claim depends on a version or date.
