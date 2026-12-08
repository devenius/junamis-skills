---
name: shell-scripting
description: "Write correct shell code with clear data flow: variables and arrays, quoting and expansion, conditionals, loops, functions, command substitution, here-documents and POSIX-safe patterns. Use when a shell script misbehaves, when choosing between bash and POSIX constructs, or when reviewing argument handling, parsing or functions. Defers process, pipeline and filesystem safety to shell-operations."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: shell
  category: languages
  kind: capability
---

# Shell scripting

Most shell bugs are data-flow bugs: a value that was one argument became three, a command substitution hid a failure, a loop body ran in a subshell, or a here-document expanded something that was meant to stay literal. Write shell so that each value has a known shape and each failure has a visible status. Prefer the portable construct when it is equally clear; use a shell extension only when the target guarantees it.

## Purpose and activation

Activate when the task is to:

- write or repair variables, arrays, conditionals, loops, functions or argument parsing in a shell script;
- decide whether a construct is POSIX `sh` or a bash/zsh/ksh extension;
- quote, split or join values correctly, including filenames with spaces and newlines;
- use command substitution, here-documents or arithmetic without losing status or data;
- review a script for `eval`, unquoted expansions, `for x in $(cmd)`, or a `while read` that runs in a subshell;
- structure a small script into functions with explicit inputs, outputs and return codes.

Outcome: working shell code with quoted data flow, explicit error handling, and a test run under the target interpreter.

## When not to use

- The question is which shell to target, or whether a script is portable across platforms - use `shell` first.
- The task is `set -euo pipefail`, traps, signals, pipelines, process management, `xargs`, temp files or destructive commands - use `shell-operations`.
- The task is OS administration - use `linux`.
- The task is a deployment or CI pipeline - use `devops-deployment` or `devops-ci-cd`.
- The data processing needs real data structures, parsing or error handling - use `python` or `nodejs`; shell should orchestrate, not reimplement a parser.

## Project discovery

Read these before writing code:

1. **Shebang and target shell.** `#!/bin/sh`, bash, zsh, or none. Confirm the real binary and version (see `shell`).
2. **Existing conventions.** Error style, function naming, logging helpers, shared libraries, lint suppressions.
3. **Data shapes.** Arguments, environment variables, files, line-oriented versus delimiter-oriented input, allowed characters.
4. **Failure policy.** Continue, retry, abort, or clean up; what exit codes callers expect.
5. **Constraints.** Old bash (macOS 3.2), BusyBox, no `local`, no arrays, read-only filesystem, no network.
6. **Verification.** Existing tests, fixtures, `shellcheck` configuration, the command that proves the script works.

```sh
printf 'shebang: '; head -n 1 script.sh
sh -n script.sh && printf 'sh syntax ok\n'
bash -n script.sh && printf 'bash syntax ok\n'
command -v shellcheck >/dev/null 2>&1 && shellcheck -s sh script.sh || true
```

## Workflow

1. **Fix the interface.** Define arguments, environment inputs, stdout, stderr and exit codes. Validate arity and values before doing work.
2. **Choose the dialect.** POSIX constructs by default; use bash features only if the shebang and the deployed version guarantee them.
3. **Model the data.** Use `"$@"` for argument lists, a scalar for one value, a newline-delimited stream with `IFS= read -r` for many lines, or an array in bash. Avoid `$*`.
4. **Quote every expansion** you do not intend to split. Use `printf`, not `echo`, for output that may start with `-` or contain escapes.
5. **Write small functions.** One job each, explicit parameters, `return` status, output via stdout. Avoid hidden globals.
6. **Handle status explicitly.** Check command substitution, `read`, `cd`, and every command whose failure matters.
7. **Test the edges.** No arguments, empty string, spaces, newline, leading dash, wildcard characters, missing file, read-only target.
8. **Verify under the target shell** and report what was not tested.

### Variables and arrays

```sh
name=value                 # no spaces around =
: "${config:?config path is required}"
```

POSIX has no arrays. The portable substitutes are `"$@"` for the argument list, a string with a deliberate `IFS`, or a temp file. In bash, `files=("a b" "c")`, `"${files[@]}"` preserves each element and `${#files[@]}` counts them; unquoted `${arr[@]}` re-splits and globs, while `"${arr[*]}"` joins into one string.

### Quoting

- `"$var"`, `"$@"`, `"$1"`, `"$(cmd)"` - default.
- `'single'` for literals; `"double"` when expansion is wanted.
- `"${var:-default}"` for optional values; `"${var:?error}"` for required ones.
- `--` before operands that may begin with `-`.
- No `eval` on untrusted input; no `echo` for arbitrary data.

### Conditionals

```sh
if [ "$status" -eq 0 ]; then
  printf 'ok\n'
elif [ -f "$path" ]; then
  printf 'file: %s\n' "$path"
else
  printf 'unexpected\n' >&2
  exit 1
fi

case $mode in
  start|stop) printf 'mode=%s\n' "$mode" ;;
  *) printf 'unknown mode: %s\n' "$mode" >&2; exit 2 ;;
esac
```

In `[ ]`, quote variables and use `=` (not `==`), `-eq`/`-ne` for numbers, `-z`/`-n` for strings, and `-f`/`-d`/`-r`/`-w`/`-x` for files. `[[ ]]` is not POSIX, and `-e` is not guaranteed by older POSIX `test`.

### Loops

```sh
for arg in "$@"; do
  printf 'arg=<%s>\n' "$arg"
done

while IFS= read -r line; do
  printf 'line=<%s>\n' "$line"
done < input.txt
```

Never `for x in $(cmd)`: it splits on whitespace and globs. A pipeline such as `cmd | while read ...` runs the loop in a subshell in most shells, so assignments are lost; redirect input instead, or use bash `lastpipe` only with awareness.

### Functions

```sh
process_dir() {
  dir=$1
  [ -d "$dir" ] || { printf 'not a directory: %s\n' "$dir" >&2; return 2; }
  printf 'processing %s\n' "$dir"
}

process_dir "$target" || exit $?
```

Use `name() { ...; }`, `return` for status, `"$@"` inside, and `local` only where supported. `function name {` is a bash/ksh extension.

### Command substitution

```sh
if result=$(grep -c '^ERROR' log.txt); then
  printf 'errors=%s\n' "$result"
else
  status=$?
  printf 'grep failed: %s\n' "$status" >&2
fi
```

Trailing newlines are removed; NUL bytes are lost; the command runs in a subshell. Quote the result. Do not use command substitution to read binary data.

### Here-documents

```sh
cat <<'EOF'
$HOME stays literal because the delimiter is quoted.
EOF

cat <<EOF
expands: $HOME
EOF
```

`<<-` strips leading tabs only, never spaces. The closing delimiter must start a line (after tabs for `<<-`). Quote the delimiter to disable expansion.

### Arithmetic

`count=$((count + 1))` is POSIX; the `(( ))` command is not. Leading zeros are read as octal in many shells, so strip them or use base-10 syntax where supported.

## Correctness, security and operations

- Validate before acting: arity, allowed values, file type, real path, numeric range.
- Never construct a command from untrusted text and run it through `eval` or `sh -c`.
- Prefer `printf '%s\n'` over `echo`; `echo` interprets `-n` and escapes differently across shells.
- Set a restrictive `umask` before creating files; write secrets only to private files, never to argv or logs.
- Keep stdout for data and stderr for diagnostics so callers can pipe safely.
- Mark version-dependent constructs: arrays, `[[ ]]`, `local`, `${var:1:2}`, `mapfile`, `read -d`, `$'...'` and `set -o pipefail` are not universal POSIX.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Unquoted expansion | Extra arguments, globs expanded | Quote; test with spaces and `*` |
| `for x in $(cmd)` | Word splitting on filenames | Use `while IFS= read -r` or `"$@"` |
| Loop variable lost | Assignment inside a piped loop | Redirect into the loop; avoid the pipeline |
| `read` eats backslashes | Windows paths or JSON corrupted | `IFS= read -r` |
| Command substitution hides failure | Empty output treated as success | `if out=$(cmd); then` or check `$?` |
| `echo` mangles data | Leading `-n`, escapes interpreted | `printf '%s\n'` |
| `local`/array/`[[` fails | Error under dash or ash | Rewrite portably or declare bash |
| Empty vs unset | `"$var"` passes an empty arg | Use `${var:-default}` deliberately |

Report blocked work as blocked: name the shell or tool missing, and do not claim a test passed.

## Verification and completion criteria

- `sh -n script.sh` and `bash -n script.sh` for syntax.
- `shellcheck -s sh script.sh` when available; fix or justify each finding.
- Run under the target shell with edge-case arguments, exercising each branch: success, invalid input, missing file, and an empty value.
- Confirm output is one field per intended value: `printf '<%s>\n' "$@"`.

Complete when:

- the dialect is explicit and every non-POSIX construct is justified;
- every expansion is quoted or deliberately split;
- loops read lines safely and do not lose state to a subshell;
- functions have explicit inputs, outputs and return codes;
- command substitutions check status;
- the script ran under the target shell with representative edge cases, or the untested cases are reported.

## Related first-party skills

- `shell` - interpreter discovery and portability target; load it when the shell or platform is uncertain.
- `shell-operations` - `set -euo pipefail`, traps, signals, pipelines, `xargs`, temp files and destructive operations.
- `linux` - OS behavior, permissions and process environment when the script touches the host.
- `software-engineering` - review and change safety for risky scripts.
- `python`, `nodejs` - when the logic outgrows shell.

## External recommendations

None. No entry in `catalog/external-skills.yaml` applies to shell scripting as of 2026-12-08, and nothing is bundled. First-party fallback: this skill, `shell` and the official shell and POSIX documentation.

## Sources

- The Open Group / IEEE, POSIX.1-2024 (IEEE Std 1003.1-2024), *Shell Command Language* (opened 2026-12-08): https://pubs.opengroup.org/onlinepubs/9799919799/utilities/V3_chap02.html
- GNU Project, *GNU Bash manual*, current release bash 5.3, manual last updated 2025-07-04 (opened 2026-12-08): https://www.gnu.org/software/bash/manual/
- zsh 5.9.2 release notes (2026-07-12) and fish 4.9.3 release notes (2026-09-08), opened 2026-12-08: https://zsh.sourceforge.io/releases.html and https://fishshell.com/docs/current/relnotes.html

Version caveat: arrays, `local`, `[[ ]]`, substring expansion and `pipefail` differ by shell and major; read the installed version rather than assuming current upstream behavior.

## Reference map

- `references/parameters-and-arrays.md` - variables, special parameters, arrays, defaults and safe list handling. Load when modeling data.
- `references/control-flow-and-functions.md` - conditionals, loops, functions, `getopts` and status handling. Load when structuring a script.
- `references/substitution-and-here-docs.md` - command substitution, arithmetic, here-documents and literal-versus-expanded blocks. Load when embedding commands or multi-line text.
- `references/failure-modes.md` - quoting, splitting, subshell and dialect failures with recovery. Load when output or state is wrong.
- `references/sources.md` - verified pages, versions and claim mapping. Load when a claim depends on a version or date.
