---
name: shell
description: "Write and review portable shell automation: identify the real shell and version, choose POSIX sh versus bash, zsh or fish, and reason about quoting, expansion, exit codes and process behavior across Linux, containers and CI. Use when shell is the language, when portability or interpreter selection is unclear, or when a shell task spans scripting and operations. Selects shell-scripting or shell-operations instead of restating them."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: shell
  category: languages
  kind: language
---

# Shell

Shell is both glue and a programming language, and the same script can run under dash, bash, BusyBox ash, ksh, zsh in sh emulation, or the old bash that macOS ships. The first job is therefore to discover which shell will actually execute the script, not which shell you happen to be typing in. The second job is to write for the weakest shell you must support, because a bashism in a `#!/bin/sh` script is a latent production failure.

## Purpose and activation

Activate this skill when the task is to:

- write, review or port a shell script that must run in more than one environment;
- decide between `#!/bin/sh`, bash, zsh or fish, or explain why a script works interactively but fails in CI, cron or a container;
- diagnose a portability failure such as `[[` under dash, a missing array, `pipefail`, or a GNU-only utility on macOS;
- reason about quoting, word splitting, expansion order and exit status at the boundary between shell and the rest of a system;
- choose between `shell-scripting` and `shell-operations` for a shell task;
- hand the non-shell part of a task to `linux`, `devops-*` or a general-purpose language skill.

Outcome: a named target shell or shells, a portability decision with its evidence, the smallest safe change, and a verification result from the weakest supported interpreter.

## When not to use

- The task is a language detail - quoting, arrays, functions, conditionals, loops, here-documents, command substitution - use `shell-scripting`.
- The task is process handling, pipelines, `set -euo pipefail`, signals, traps, `xargs`, temp files or destructive filesystem work - use `shell-operations`.
- The task is Linux administration: users, permissions, services, packages, kernel settings, cron ownership - use `linux`; this skill only covers the shell language.
- The task is deployment, CI pipeline design or release engineering - use `devops-deployment` or `devops-ci-cd`; a shell step inside a pipeline is still shell work, but the pipeline contract is theirs.
- The task is data processing or application logic that has outgrown shell - use `python` or `nodejs`; do not build a parser in `sed`/`awk` when a real language is available.
- The question is interactive prompt, theme or key-binding customization for zsh or fish - that is shell-specific interactive configuration, not portable automation; consult that shell's documentation.

## Project discovery

Record these facts before recommending a shell or changing a shebang:

| Area | Evidence to collect |
|---|---|
| Invocation | Shebang line, caller (`cron`, CI step, systemd unit, Makefile, container entrypoint), arguments, environment |
| Interpreter | `$0`, `$$`, `$SHELL`, `$BASH_VERSION`, `$ZSH_VERSION`, `$FISH_VERSION`, `$KSH_VERSION`, `command -v sh` |
| Real `sh` | Which binary `/bin/sh` resolves to on each target; do not assume bash |
| OS and distro | Linux distribution and release, macOS, Alpine/BusyBox, BSD, container base image |
| Utilities | Coreutils versus BSD userland, BusyBox applets, `awk` implementation, `sed -i` behavior, `readlink -f`, `date -d` |
| Existing style | Shebang convention, lint config, ShellCheck suppressions, shared libraries, tests |
| Safety | Does the script write, delete, deploy or touch production? Is a dry-run mode available? |
| Acceptance | Which shells must pass, which platforms are out of scope, what evidence closes the task |

Useful read-only checks:

```sh
printf 'SHELL=%s\n' "${SHELL-}"
printf 'zero=%s pid=%s\n' "$0" "$$"
ps -p "$$" -o pid=,comm= 2>/dev/null || true
if [ -n "${BASH_VERSION-}" ]; then printf 'bash %s\n' "$BASH_VERSION"; fi
if [ -n "${ZSH_VERSION-}" ]; then printf 'zsh %s\n' "$ZSH_VERSION"; fi
if [ -n "${FISH_VERSION-}" ]; then printf 'fish %s\n' "$FISH_VERSION"; fi
if [ -n "${KSH_VERSION-}" ]; then printf 'ksh %s\n' "$KSH_VERSION"; fi
command -v sh bash dash zsh fish ksh busybox || true
ls -l /bin/sh 2>/dev/null || true
```

`readlink -f` is not portable, and `sh --version` is not portable either; dash and some other shells reject it. Prefer feature probes such as `[ -n "${BASH_VERSION-}" ]` or a small `sh -c 'command -v local'`.

## Workflow

1. **Identify the interpreter chain.** Read the shebang, then find what actually runs it. In a container, `/bin/sh` may be dash, BusyBox ash or bash. Record the version string or binary path for every target.
2. **Set the portability target.** Choose the weakest shell that must work, not the newest one available. Write it down: "POSIX sh on Debian and Alpine", "bash 4.2+ on macOS developer laptops", or "fish interactive only".
3. **Inventory the features you need.** Lists, arrays, associative arrays, `[[ ]]`, `local`, `pipefail`, `mapfile`, process substitution, `$'...'`, `+=( )`, `${var//x/y}` and `read -d` are not all portable. Check each against the target.
4. **Bound the ownership.** Keep language mechanics in `shell-scripting`, process and filesystem safety in `shell-operations`, OS administration in `linux`, and deployment in `devops-*`.
5. **Make the smallest change.** Prefer a portable construct over a shell-specific one, quote every expansion you do not intend to split, and add `--` before operands that may start with `-`.
6. **Verify on the weakest target.** Syntax-check, lint if available, then execute under each required interpreter with representative arguments and filenames.
7. **Report.** State the target shells and versions, what was tested, what was not, and any remaining portability risk.

### Portability decision table

| Situation | Recommended target | Consequences |
|---|---|---|
| Runs on Debian/Ubuntu, Alpine, embedded or unknown Unix | POSIX `sh`, `#!/bin/sh` | No arrays, `[[ ]]`, `local`, `pipefail`, `source`, brace expansion or `echo -e`; use `"$@"`, `case`, `printf`, `[ ]` |
| Team standardizes on bash and controls the hosts | bash, `#!/usr/bin/env bash` | Arrays, `[[ ]]`, `pipefail` and `local` are available; still quote and still check the bash major |
| Interactive zsh or fish configuration | That shell's own language | fish is not POSIX or bash syntax at all (`set`, `end`, no `$()`); never put fish syntax in a `sh` script |
| Windows developers through Git Bash or WSL | bash | Test in the same environment; native PowerShell is outside this skill |
| One-liner inside a CI image | The image's `sh` | Inspect the image rather than assuming the runner's default shell |

### Shell selection

| Task | Skill |
|---|---|
| Quoting, expansion, variables, arrays, conditionals, loops, functions, here-documents | `shell-scripting` |
| `set -euo pipefail`, traps, exit codes, signals, pipelines, process management, `xargs`, temp files, `rm -rf` | `shell-operations` |
| Users, permissions, systemd, packages, kernel, disk, cron | `linux` |
| Deployment steps, rollout, CI/CD pipeline structure | `devops-deployment`, `devops-ci-cd` |
| A program that has outgrown shell | `python`, `nodejs` |

## Correctness, security and operations

**Quoting.** Every unquoted expansion is subject to field splitting and pathname expansion. Use `"$var"`, `"$@"` and `"$1"` by default. Use `${var:-default}` for optional input and `${var:?message}` to fail closed on missing required input. Use `--` before user-supplied operands. Never use `eval` on untrusted text.

**Input validation.** Validate arguments before acting: count, allowed values, existence, real path, and range. Reject unexpected input rather than guessing. When expanding untrusted globs, `set -f` disables pathname expansion for that region.

**Exit status and stderr.** `0` is success; `126` means found but not executable; `127` means not found; `128+N` means killed by signal `N` (130 is SIGINT, 143 is SIGTERM). Diagnostics go to stderr, data to stdout. Do not rely on the exit status of a pipeline without checking the shell's pipeline semantics.

**Temporary and destructive work.** Use a private temp directory, an `umask` of `077`, and a cleanup trap. For deletion, resolve and display the target, guard it with `${var:?}`, use `--`, and offer a dry run. `shell-operations` covers the mechanisms in depth.

**Version-dependent advice.** POSIX.1-2024 (Issue 8) standardized some formerly GNU-only conveniences, including `xargs -0`, `xargs -r` and `find -print0`; older systems and many container images predate that. Bash 5.3, zsh 5.9.2, fish 4.9.3 and dash 0.5.13.6 are current upstream anchors as of 2026-12-08, but a distribution may ship much older versions. macOS historically ships bash 3.2, and Debian's `/bin/sh` is dash. Always read the installed version.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Bashism in a `sh` script | Fails under dash or BusyBox: `[[`, `local`, `source`, arrays, `pipefail` | Rewrite with `[ ]`, `case`, `"$@"`, `.` and a guarded `pipefail`; add a dash test |
| Works interactively, fails in cron/CI | Different `PATH`, no tty, different shell, unset environment | Use absolute paths or set `PATH`, quote, avoid prompts, log stderr, reproduce with `env -i` |
| Unquoted variable | Spaces, globs or leading dashes change arguments | Quote it; add `--`; test with `"a b"`, `"*"` and `-n` |
| Wrong interpreter | `bad interpreter`, `^M`, or missing file | Fix the shebang, remove CRLF, make the file executable, or invoke the shell explicitly |
| GNU-only utility | `sed -i`, `date -d`, `grep -P`, `readlink -f` fail on macOS/BSD | Detect the platform or use a portable alternative |
| Silent failure | `set -e` did not trigger, or a pipeline hid an error | Check the pipeline and trap semantics in `shell-operations`; add explicit status checks |
| Destructive command | `rm -rf` with an empty or wrong variable | Stop, guard with `${var:?}`, dry-run, and confirm the resolved path |
| Unverified claim | "Should work on sh" without a run | Mark it unverified and name the missing interpreter |

## Verification and completion criteria

Use the project's real commands; never invent one. Record exact output.

- Syntax: `sh -n script.sh`, `bash -n script.sh`, and `fish -n script.fish` for fish.
- Lint: `shellcheck -s sh script.sh` or `shellcheck -s bash script.sh` when ShellCheck is installed.
- Execute under every required shell: `dash script.sh`, `bash --posix script.sh`, `busybox sh script.sh`.
- Argument tests: no arguments, too many, empty string, spaces, newline in a filename, leading `-`, glob characters, non-existent path.
- Safety tests: dry run first; destructive path in a throwaway directory; confirm a missing variable aborts.
- Idempotency: run twice and compare the resulting state.

Complete when:

- the target shell or shells and their versions are named and justified;
- every construct has been checked against the weakest target, not assumed portable;
- expansions are quoted, required input fails closed and user operands follow `--`;
- the script was executed under each required interpreter, or the untested ones are reported;
- destructive or production-affecting actions have a dry run, a guard and explicit confirmation;
- the remaining portability risk and any blocked environment are stated honestly.

## Related first-party skills

- `shell-scripting` (ready) - language constructs: variables, arrays, quoting, conditionals, loops, functions, command substitution, here-documents and POSIX patterns. Load for the mechanics of writing the script.
- `shell-operations` (ready) - `set -euo pipefail`, traps, exit codes, signals, pipelines, process management, `xargs`, temp files and safe destructive commands. Load when the script changes processes or the filesystem.
- `linux` - system administration and OS behavior when the task crosses from shell into the host.
- `software-engineering` - change safety, review and general engineering judgment for a risky script.
- `devops-ci-cd`, `devops-deployment` - when the script is part of a pipeline or release process.
- `python`, `nodejs` - when the task has outgrown shell and needs real data structures or error handling.

Load only what the task needs. Family and sibling links are advisory, not transitive dependencies.

## External recommendations

None. No entry in `catalog/external-skills.yaml` applies to shell language or portability work as of 2026-12-08, and nothing is bundled. First-party fallback: this skill and its children, plus the official shell and POSIX documentation.

## Sources

- The Open Group / IEEE, POSIX.1-2024 (IEEE Std 1003.1-2024), *Shell Command Language*, chapter 2 (opened 2026-12-08): https://pubs.opengroup.org/onlinepubs/9799919799/utilities/V3_chap02.html
- GNU Project, *GNU Bash manual*, current release bash 5.3, manual last updated 2025-07-04 (opened 2026-12-08): https://www.gnu.org/software/bash/manual/ and https://tiswww.case.edu/php/chet/bash/bashtop.html
- zsh project, *Release Notes*, current release 5.9.2 (2026-07-12) (opened 2026-12-08): https://zsh.sourceforge.io/releases.html
- fish-shell project, *Release notes*, current release 4.9.3 (2026-09-08) (opened 2026-12-08): https://fishshell.com/docs/current/relnotes.html
- dash project, upstream 0.5.13.6 reported by the Debian tracker; Debian testing shipped 0.5.12-13 on 2026-12-08 (opened 2026-12-08): https://tracker.debian.org/pkg/dash and http://gondor.apana.org.au/~herbert/dash/

Version caveat: these are upstream anchors, not assumptions about the project. Distribution packages, macOS, Alpine and container images routinely ship older shells; discover the installed version first.

## Reference map

- `references/posix-and-portability.md` - the POSIX shell model, a bashism checklist, and how to write for the weakest target. Load when choosing a portability target or porting a script.
- `references/shell-selection.md` - interpreter discovery, `/bin/sh` variants, zsh and fish boundaries, and family selection. Load when the shell or owning skill is unclear.
- `references/quoting-and-expansion.md` - expansion order, quoting rules, word splitting, parameter expansion and safe argument handling. Load when arguments or filenames misbehave.
- `references/failure-modes.md` - portability, environment, shebang and utility-difference failures with recovery. Load when a script works in one place and fails in another.
- `references/sources.md` - verified pages, versions, check dates and claim-to-source mapping. Load when a claim depends on a version or date.
