# Failure modes

## Portability failures

| Symptom | Cause | Fix |
|---|---|---|
| `[[: not found` or `Syntax error: "(" unexpected` | `[[ ]]` under dash/ash | Use `[ ]`, `case`, or `test` |
| `local: not found` | `local` on a minimal shell | Test the target, rename variables, or use a function-scoped convention |
| `set: Illegal option -o pipefail` | dash or another shell without `pipefail` | Guard the option or avoid relying on it |
| `arr: not found` / `bad substitution` | Arrays or `${var/x/y}` under POSIX sh | Use `"$@"` or a list file; use `case`/`sed` |
| `Bad substitution` on `${var:1:2}` | Substring expansion is an extension | Use `sed`/`cut` or accept bash |
| `source: not found` | `source` is bash/ksh | Use `. file` |

## Environment failures

- **Works interactively, fails in cron.** `PATH`, `HOME`, locale and tty differ. Set an explicit `PATH`, use absolute paths, and log to a file.
- **Works on the developer machine, fails in the container.** Different `sh`, missing GNU utilities, different locale, different user.
- **`bad interpreter: /bin/bash^M`.** CRLF line endings from Windows. Convert to LF.
- **Permission denied.** Missing executable bit, no read permission, `noexec` mount, or the wrong interpreter path.
- **Argument list too long.** Hit `ARG_MAX`. Use `find ... -exec ... {} +` or `xargs`.

## Utility differences

- `sed -i` needs an argument on macOS/BSD but not GNU; prefer writing to a temp file and moving it.
- `date -d` is GNU; BSD uses `date -j -f`.
- `grep -P`, `grep -o` (o is now common), `sort -z`, `readlink -f`, `mktemp`, `realpath` vary.
- `find -delete` and `-print0` are extensions or recent additions; `-exec ... {} +` is the portable aggregation form.
- `xargs -0` and `-r` are POSIX.1-2024, but absent from older systems.
- `awk` differs between BWK awk, gawk and mawk; avoid gawk-only features.

## Quoting and expansion failures

- Unquoted variable containing spaces or globs.
- Leading dash interpreted as an option.
- `for x in $(cmd)` splits on whitespace and globs.
- `read` without `-r` eats backslashes.
- `echo "$x"` interprets `-n` or escapes; use `printf '%s\n' "$x"`.
- Command substitution strips trailing newlines.

## Recovery protocol

1. Reproduce with the smallest command and the actual interpreter: `dash -x script.sh`.
2. Capture stderr and the exit status; do not paper over the failure with `|| true`.
3. Print the arguments at the boundary: `printf '<%s>\n' "$@"`.
4. Check the shell and utility versions before changing the code.
5. Fix the cause, then add the failing case to the test matrix.
6. If the target is unavailable, report the work as unverified and name the missing shell or platform.
