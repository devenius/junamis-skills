# Failure modes

## Quoting and splitting

| Symptom | Cause | Fix |
|---|---|---|
| Command receives three arguments instead of one | Unquoted `$var` | Use `"$var"` |
| `for` loop iterates over words, not files | `for x in $(ls)` | `for x in ./*` or `while IFS= read -r` |
| Glob expands unexpectedly | Unquoted variable containing `*` | Quote, or `set -f` around untrusted expansion |
| Option error for a filename | Leading `-` parsed as an option | Insert `--`, or prefix with `./` |
| Empty argument disappears | `$var` unquoted when empty | `"${var:-}"` |

## Subshell surprises

```sh
count=0
printf 'a\nb\n' | while IFS= read -r line; do count=$((count + 1)); done
printf '%s\n' "$count"   # 0 in bash and dash
```

The loop ran in a subshell. Fix by redirecting input: `while ...; done < file`, or use a shell feature such as bash `lastpipe` with awareness. The same applies to assignments inside `$( )` and `( )`.

## Status masking

- `cmd | tee log` returns the status of `tee`, not `cmd`.
- `cmd || true` hides the failure.
- `if ! cmd; then echo $?; fi` prints the inverted status.
- `local x=$(cmd)` in bash returns the status of `local`, not `cmd`; declare and assign separately.
- `var=$(false)` behavior under `set -e` varies by shell and version; test it.

## Read and IFS

- `read` without `-r` removes backslashes.
- Default `IFS` strips leading and trailing whitespace.
- `read` returns non-zero at EOF; a `while read` loop handles it, but `read` in an `if` needs care.
- Last line without a trailing newline is still returned, but some tools drop it.

## Numeric and test errors

- `[ "$x" -eq 0 ]` with `x=abc` prints an error and returns 2.
- `[ "$x" = y ]` is safe; `[ $x = y ]` is not.
- `[ 1 -lt 2 -a 3 -gt 4 ]` is ambiguous; use separate tests.
- `08` in arithmetic is an octal error.

## Dialect errors

- `[[`, arrays, `local`, `source`, `+=`, `${var:1:2}`, `read -p`, `mapfile`, `pipefail` under `sh`.
- `function` keyword, `select`, `(( ))` under dash.
- fish syntax (`set`, `end`, `if ... end`) in a `sh` script.

## Utility differences

- `sed -i` argument rules, `date -d`, `grep -P`, `readlink -f`, `mktemp` flags.
- `sort -z`, `xargs -0` (POSIX.1-2024 but not older systems), `find -delete`.
- `awk` extensions (`gensub`, `asort`) absent in mawk/BWK awk.

## Recovery protocol

1. Print the exact arguments at the boundary: `printf '<%s>\n' "$@"`.
2. Trace with `sh -x script.sh` and read the expanded commands.
3. Reproduce under the smallest failing input and the actual shell.
4. Fix the data flow, not the symptom; then add the case to the tests.
5. If the target shell or utility is unavailable, report the case as unverified.
