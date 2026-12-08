# Script safety

## What `set -e` actually does

POSIX: the shell exits when a command fails, except:

- the command is part of an `if`, `while`, `until`, `elif` or `!` condition;
- the command is in an `&&` or `||` list other than the last command;
- the command is in a pipeline other than the last element (without `pipefail`);
- the command is a compound command or function whose failure is being tested;
- the failure is inside a subshell whose status is not checked;
- the shell is interactive and the command is not `exit`.

```sh
set -e
false || printf 'handled\n'     # does not exit
if false; then :; fi            # does not exit
false | true                   # does not exit without pipefail
false | true                   # exits with pipefail
```

`set -e` is a safety net, not a substitute for checking the commands that matter. It is also inconsistently implemented in edge cases; test on the target shell.

## `set -u`

```sh
set -u
printf '%s\n' "${optional:-}"   # safe
printf '%s\n' "$1"              # error when $1 is unset
```

Use `${1:-}` for optional positional parameters and `${var:-}` for optional variables. Some older bash versions treat `"$@"` as unset under `-u` when there are no arguments; `${@:-}` or a count check avoids it.

## `set -o pipefail`

- Supported by bash, ksh, zsh and some others; dash rejects it with `Illegal option -o pipefail`.
- The pipeline status is the last non-zero status of any element (rightmost, in bash).
- It exposes SIGPIPE: `yes | head -n 1` can return 141.
- `grep` with no match returns 1 and can abort the script under `set -e` plus `pipefail`. Put expected-failure commands in `if` or append `|| true` only with a comment.

## Traps

```sh
cleanup() {
  status=$?
  trap - EXIT                 # avoid recursion
  [ -z "$tmp" ] || rm -rf -- "${tmp:?}"
  exit "$status"
}
trap cleanup EXIT HUP INT TERM
```

Facts:

- `trap` handlers run for signals that can be caught. `KILL` and `STOP` cannot be caught.
- `0` and `EXIT` both mean shell exit; `EXIT` is not recognized by every POSIX shell.
- The handler runs when the shell is next able to act, typically after the current foreground command. A sleeping child delays it.
- `$?` inside the handler is the status at entry; save it before running commands.
- `trap - SIGNAL` resets; `trap '' SIGNAL` ignores.
- A trap set in a subshell does not survive into the parent.
- For INT, the conventional exit is 130; for TERM, 143.
- If a child is running, the trap must decide whether to wait, forward the signal, or kill it.

## Exit status propagation

```sh
run_step
status=$?
if [ "$status" -ne 0 ]; then
  printf 'step failed: %s\n' "$status" >&2
  exit "$status"
fi
```

- `exit` accepts 0-255; larger values wrap modulo 256.
- Piping to `tee` or `logger` hides the producer's status unless `pipefail` is set.
- A function returns the status of its last command unless it uses `return`.
- In an `if cmd; then`, `$?` inside the branch is the status of `then`, not `cmd`; capture it first.

## Signals and children

```sh
child=
trap 'kill -TERM "$child" 2>/dev/null; wait "$child"; exit 143' TERM
command &
child=$!
wait "$child"
```

- `wait "$pid"` returns the child's status, or 128+signal if it was killed.
- `kill -0 "$pid"` checks existence; PIDs can be reused.
- Signal a specific PID, not `-1` or your own process group, unless you deliberately created and own that group.
- Orphans keep running after the parent exits; clean them up or document that they are intentional.

## Recommended shape

```sh
#!/bin/sh
set -eu
if (set -o pipefail) 2>/dev/null; then set -o pipefail; fi

tmp=
cleanup() { status=$?; [ -z "$tmp" ] || rm -rf -- "${tmp:?}"; exit "$status"; }
trap cleanup 0 1 2 15

: "${INPUT:?INPUT is required}"
tmp=$(mktemp -d) || exit 1
# work
```

Keep the guarded `pipefail` probe for scripts that may run under dash.
