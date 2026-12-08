# Quoting and expansion

## Expansion order

After tokenization, the shell performs, in order:

1. tilde expansion, parameter expansion, command substitution and arithmetic expansion;
2. field splitting on the results of step 1 (using `IFS`);
3. pathname expansion (globbing), unless `set -f` is active;
4. quote removal.

This order explains common bugs: an unquoted variable is split and globbed after expansion, and quotes created by expansion are not re-interpreted. `"$var"` is one field; `$var` may be zero, one or many.

## Quoting rules

| Form | Behavior |
|---|---|
| `'literal'` | Everything literal; cannot contain a single quote |
| `"double"` | `$`, backtick and `\` remain special; splitting and globbing suppressed |
| `\c` | Escapes the next character outside quotes; inside double quotes only `$`, backtick, `\`, newline |
| `$'ansi'` | ANSI-C escapes in bash/ksh/zsh and POSIX.1-2024; not in older shells |

Rules that prevent most incidents:

- Quote by default: `"$var"`, `"$@"`, `"$1"`, `"$(cmd)"`.
- Do not quote the right-hand side of a `case` pattern or the pattern in `${var#pattern}` unless you mean a literal.
- `"$*"` joins with the first `IFS` character; `"$@"` preserves separate arguments. Use `"$@"`.
- Empty vs unset: `"$var"` is an empty argument; `$var` disappears. `"${var:-default}"` covers both for defaults.
- `"${var:?message}"` exits (or writes to stderr and exits) when unset or null; use it for required paths.
- Array or list expansions need their own quoting: `"${arr[@]}"` in bash; `"$@"` in POSIX.

## Word splitting and IFS

```sh
set -- "a b" "c"
for x in "$@"; do printf '<%s>\n' "$x"; done   # <a b> <c>
for x in $@;    do printf '<%s>\n' "$x"; done   # <a> <b> <c>
```

For line input, set `IFS` for the `read` only:

```sh
while IFS= read -r line; do
  printf '%s\n' "$line"
done < input.txt
```

`IFS= read -r` preserves leading and trailing whitespace and backslashes. `read` without `-r` processes backslash escapes, which corrupts Windows paths and JSON.

## Parameter expansion that is portable

```sh
${var:-default}     # default if unset or null
${var:=default}     # assign default
${var:?message}     # error if unset or null
${var:+alt}         # alt if set and non-null
${#var}             # length
${var#prefix}       # remove shortest prefix
${var##prefix}      # remove longest prefix
${var%suffix}       # remove shortest suffix
${var%%suffix}      # remove longest suffix
```

`${var:offset:length}`, `${var/pat/rep}`, `${var//pat/rep}`, `${var^^}` and case modification are extensions; check the target before using them in `sh`.

## Command substitution

```sh
if output=$(command 2>&1); then
  printf '%s\n' "$output"
else
  status=$?
  printf 'failed (%s): %s\n' "$status" "$output" >&2
  exit "$status"
fi
```

- Trailing newlines are stripped; do not round-trip binary data.
- A command substitution runs in a subshell: assignments inside it do not affect the parent.
- Always quote the result. Unquoted `$(...)` splits and globs.
- Check the status explicitly; with `set -e` semantics vary by context.

## Safe argument handling

```sh
[ "$#" -ge 1 ] || { printf 'usage: %s DIR\n' "$0" >&2; exit 2; }
dir=$1
[ -d "$dir" ] || { printf 'not a directory: %s\n' "$dir" >&2; exit 2; }
rm -rf -- "${dir:?refusing empty path}"
```

- `--` terminates option parsing for most utilities.
- Validate before use: existence, type, resolved path, allowed prefix.
- With untrusted globs, `set -f` before expansion.
- Never `eval` untrusted input; there is no safe quoting function for arbitrary eval in POSIX sh.

## Globbing

- `*` and `?` match filenames; if nothing matches, the pattern stays literal (unless `nullglob`, which is a bash/zsh extension).
- Hidden files require an explicit `.*` pattern; `.*` also matches `.` and `..` in some shells, so filter them.
- Filenames can contain spaces, newlines and leading dashes. Use `find` with `-exec ... {} +`, and `--` where accepted.
