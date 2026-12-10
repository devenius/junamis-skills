# shell-scripting fixture

A tiny offline project that copies new or changed files from a source tree into
a destination. The same job is written twice to contrast a bash script with a
POSIX-portable one.

| Path | Interpreter | What it demonstrates |
|---|---|---|
| `scripts/backup.sh` | bash | `set -euo pipefail`, arrays, `[[ ]]`, `(( ))`, process substitution, `read -d ''` |
| `scripts/posix.sh` | POSIX sh | `set -eu`, `"$@"`, `[ ]`, `$(( ))`, redirected `while read` (no subshell), `trap` cleanup |
| `scripts/run-tests.sh` | bash | black-box assertions on exit status, output and copied trees |

## Run

From this directory:

```sh
bash -n scripts/backup.sh
sh -n scripts/posix.sh
bash scripts/run-tests.sh
```

`run-tests.sh` creates a temporary source tree, exercises the success,
idempotent, changed-file, usage-error, missing-source and
destination-inside-source paths for both variants, and exits non-zero if any
assertion fails.

## Limitations

- The POSIX variant reads a newline-delimited file list, so filenames
  containing newlines are out of scope there; the bash variant handles them
  with `-print0`.
- No network, no dependencies outside a POSIX userland (`find`, `sort`, `cmp`,
  `cp`, `mkdir`, `mktemp`, `diff`).
