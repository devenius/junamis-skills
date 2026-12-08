# Control flow and functions

## `if`, `elif`, `else`

```sh
if [ "$status" -eq 0 ]; then
  printf 'ok\n'
elif [ -f "$path" ]; then
  printf 'file: %s\n' "$path"
else
  printf 'unexpected\n' >&2
  exit 1
fi
```

The condition is a command; its exit status decides the branch. `[` is a command (also `test`), so it needs spaces and quoting: `[ "$x" = y ]`.

## `test` / `[ ]` operators

| Test | Meaning |
|---|---|
| `-z "$s"` / `-n "$s"` | empty / non-empty string |
| `"$a" = "$b"` / `!=` | string equality (use `=`, not `==`) |
| `"$a" -eq "$b"` | numeric equality (`-ne`, `-lt`, `-le`, `-gt`, `-ge`) |
| `-f`, `-d`, `-r`, `-w`, `-x`, `-s` | file, directory, readable, writable, executable, non-empty |
| `-e` | exists - common extension, not in older POSIX test |
| `!`, `-a`, `-o`, `( )` | negation and boolean operators; prefer separate `if`s or `case` |

Quote every variable in `[ ]`. `[ -n $x ]` with `x='a = b'` becomes a syntax error or a different test.

`[[ ]]` in bash/ksh/zsh is not POSIX. It does not split or glob its operands and supports `=~` and `&&`/`||`. Do not mix its rules with `[ ]`.

## `case`

```sh
case $1 in
  start|stop|restart) printf 'action=%s\n' "$1" ;;
  -*) printf 'unknown option: %s\n' "$1" >&2; exit 2 ;;
  *)  printf 'unknown command: %s\n' "$1" >&2; exit 2 ;;
esac
```

`case` is POSIX, supports glob patterns, and is the portable replacement for many `if` chains and for `[[ =~ ]]` when a glob suffices. Quote literal strings, not the pattern.

## Loops

```sh
for arg in "$@"; do ...; done
for i in 1 2 3; do ...; done
while condition; do ...; done
until condition; do ...; done
```

Rules:

- Never `for x in $(command)`; iterate over `"$@"`, a glob, or `while read`.
- `break` exits the loop; `continue` skips to the next iteration.
- In a pipeline, the loop may run in a subshell: `printf 'a\n' | while read -r x; do n=$x; done; echo "$n"` prints nothing in bash by default and in dash. Redirect instead.
- `for f in *; do` iterates glob results; if nothing matches, `f` is the literal `*` in POSIX shells.

## Functions

```sh
log() {
  printf '%s\n' "$*" >&2
}

process_file() {
  file=$1
  [ -f "$file" ] || { log "not a file: $file"; return 2; }
  wc -l "$file"
}

process_file "$target" || exit $?
```

- Define with `name() { ...; }`; `function name {` is an extension.
- `return N` sets the function status; without it the status is the last command.
- `exit` in a function exits the whole shell; `return` exits the function.
- `"$@"` inside a function is the function's arguments, not the script's.
- Output goes to stdout; diagnostics to stderr. Capture with `out=$(process_file f)` and check status.
- `local` is not required by POSIX. Use it only when the target supports it.

## Argument parsing

```sh
while [ "$#" -gt 0 ]; do
  case $1 in
    -n) dry_run=1 ;;
    -d) shift; dir=${1:?missing directory after -d} ;;
    --) shift; break ;;
    -*) printf 'unknown option: %s\n' "$1" >&2; exit 2 ;;
    *) break ;;
  esac
  shift
done
```

`getopts` is POSIX and handles clustered short options:

```sh
while getopts 'nd:' opt; do
  case $opt in
    n) dry_run=1 ;;
    d) dir=$OPTARG ;;
    \?) exit 2 ;;
  esac
done
shift $((OPTIND - 1))
```

`shift` past the end fails; check `$#` first. After parsing, validate required values.

## Status handling

```sh
if ! command; then
  status=$?
  printf 'command failed: %s\n' "$status" >&2
fi
```

`!` inverts the status, so `$?` after `if !` is the inverted value; capture the real status inside the branch carefully or run the command plainly and test `$?`. `set -e` has exceptions in conditions and `&&`/`||` lists; do not use it as the only error handling. See `shell-operations`.
