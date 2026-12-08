# Parameters and arrays

## Parameter kinds

| Kind | Example | Notes |
|---|---|---|
| Variable | `$name`, `${name}` | Braces required before a following name character |
| Positional | `$1`, `${10}` | `$10` is `$1` followed by `0` |
| Special | `$?`, `$$`, `$!`, `$#`, `$0`, `$@`, `$*`, `$-` | Status, PID, last background PID, count, argv0, argument lists, flags |

Assign with no spaces: `name=value`. `name = value` runs a command named `name`. An assignment prefix on a command (`LC_ALL=C sort`) applies only to that command.

## Special parameters

- `$?` - exit status of the last pipeline.
- `$$` - PID of the shell; in a subshell it is the parent shell PID.
- `$!` - PID of the last asynchronous command; use with `wait`.
- `$#` - number of positional parameters.
- `"$@"` - each positional parameter as a separate field. This is the correct list expansion.
- `"$*"` - all parameters joined by the first `IFS` character.
- `$0` - shell or script name.
- `$-` - current option flags.

## Defaults and guards

```sh
: "${input:?input file is required}"   # exit if unset or null
out=${output:-/tmp/out}                # default if unset or null
mode=${MODE-default}                  # default only if unset
suffix=${file##*.}                    # longest prefix removal
base=${file%.*}                       # shortest suffix removal
```

Use `:?` for paths that are about to be written or deleted. It turns a silent empty variable into an immediate, visible failure.

## Arrays

Arrays are a bash/ksh/zsh feature; POSIX `sh` has none.

```bash
names=("alice" "bob smith")
names+=("carol")
printf '%s\n' "${names[@]}"
printf 'count=%d\n' "${#names[@]}"
printf 'first=%s\n' "${names[0]}"
for n in "${names[@]}"; do printf '<%s>\n' "$n"; done
```

Rules:

- Always quote `"${arr[@]}"` when passing elements.
- `"${!arr[@]}"` gives indices in bash; `${!name}` also does indirect expansion, so check context.
- Associative arrays need `declare -A` in bash 4+; macOS bash 3.2 lacks them.
- Sparse arrays: `${#arr[@]}` counts elements, not the highest index.

Portable substitutes:

```sh
# argument list
set -- "a b" c
for x in "$@"; do printf '<%s>\n' "$x"; done

# line list
while IFS= read -r line; do
  printf '<%s>\n' "$line"
done < list.txt
```

## Reading input

```sh
while IFS= read -r line; do ...; done < file     # preserves whitespace and backslashes
while IFS=: read -r user pass uid gid rest; do ...; done < /etc/passwd
```

`read` returns non-zero at end of input; the loop handles that. `read -r` is POSIX. `read -p`, `-n`, `-d`, `-t` are extensions.

## Environment and export

- `export name=value` makes it visible to children.
- Assignment without `export` stays in the current shell.
- `env -i` runs with a clean environment, useful to reproduce cron failures.
- Never put secrets in argv (`ps` exposes them) or exported variables you do not need.

## Scope

POSIX has no `local`. Widely used implementations support it, but a minimal shell may not. Portable alternatives: unique `_function_name` variables, subshell scope `( ... )`, or explicit save/restore.
