# POSIX and portability

## The portability model

A shell script is portable when it depends only on behavior every target shell guarantees. In practice that means writing to the weakest shell in the matrix, not to the shell you use interactively.

Three layers decide behavior:

1. **The shell language** - POSIX `sh` is the common denominator. bash, zsh, ksh and fish add syntax and change defaults.
2. **The utilities** - `sed`, `awk`, `grep`, `date`, `find`, `xargs`, `readlink` and `mktemp` differ between GNU, BSD/macOS, BusyBox and Solaris userlands.
3. **The environment** - locale, `IFS`, `PATH`, `umask`, terminal, available file descriptors, and whether the script runs from cron, a container or an interactive session.

## What `#!/bin/sh` actually means

`/bin/sh` is not a fixed program:

| Platform | Typical `/bin/sh` |
|---|---|
| Debian, Ubuntu | dash |
| Alpine, many containers | BusyBox ash |
| macOS | bash in POSIX mode (historically bash 3.2) |
| FreeBSD | sh (a ksh-derived shell) |
| Some enterprise Unix | legacy Bourne or ksh |

Never infer the shell from the shebang alone. Probe it, and run your tests under the actual binary.

## Bashism checklist

These are not guaranteed by POSIX `sh`:

- `[[ ... ]]` and `=~`; use `[ ... ]`, `case`, or a utility.
- Arrays (`arr=(a b)`, `${arr[@]}`, `${#arr[@]}`) and associative arrays. Use `"$@"`, a newline-delimited list with `IFS`, or a temp file.
- `local` (widely implemented, but not required by POSIX). Test it on the target or use a `_prefix` naming convention.
- `source file`; the POSIX form is `. file`.
- `function name { ... }`; use `name() { ...; }`.
- `set -o pipefail`, `$PIPESTATUS`; only some shells provide them.
- `$'...'` ANSI-C quoting (POSIX.1-2024 added dollar-single-quotes, older shells lack it).
- Brace expansion `{a,b}`, `{1..3}`.
- `+=` assignment, `${var//pat/rep}`, `${var:offset:length}`, `${var^^}`.
- `&>`, `>|` distinctions, `{fd}>file`, process substitution `<(cmd)`.
- `echo -n` and `echo -e`; use `printf`.
- `read -p`, `read -d`, `read -n`, `mapfile`, `select`.
- `(( ))` arithmetic command (POSIX has only `$(( ))` expansion).
- `[[ -v var ]]`, `[ -e path ]` (a common extension), `[ x == y ]` (use `=`).

## Writing for the weakest target

- Quote every expansion you do not intend to split: `"$var"`, `"$@"`, `"$1"`.
- Use `printf`, not `echo`, for anything with escapes, leading `-`, or formatting.
- Use `case` for pattern matching and option parsing when `getopts` does not fit.
- Use `"$@"` for argument lists, never `$*`.
- Use `while IFS= read -r line; do ...; done < file` rather than `for line in $(cat file)`.
- Prefer `find ... -exec cmd {} +` over parsing `ls` output.
- Use `${var:-default}`, `${var:?message}`, `${var#prefix}`, `${var%%suffix}`.
- Keep one command per line, check statuses explicitly, and avoid clever one-liners in destructive code.
- Avoid `eval`; if it is unavoidable, quote with a known-safe mechanism and document why.

## POSIX.1-2024 notes

Issue 8 (2024) tightened and added behavior, including dollar-single-quotes in the shell language, `xargs -0`, `xargs -r` and `find -print0`. A script that relies on those additions may still fail on older systems or on shells implementing Issue 7. Check the target's documentation rather than assuming the current standard is deployed.

## Verification matrix

Run the same script with the same fixtures under each required shell:

```sh
for sh in dash bash "busybox sh"; do
  printf '== %s ==\n' "$sh"
  $sh ./script.sh --dry-run "arg with space" "" || printf 'failed: %s\n' "$?"
done
```

Record which shells were available and which were not. A matrix with one entry is a test of that shell only.
