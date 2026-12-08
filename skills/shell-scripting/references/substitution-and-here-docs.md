# Substitution and here-documents

## Command substitution

```sh
out=$(command)
out=$(command 2>&1)
```

- Runs in a subshell: variable assignments inside are lost.
- Trailing newlines are stripped. Internal newlines remain.
- NUL bytes are lost; do not use it for binary data.
- Unquoted, the result is split and globbed. Quote it: `printf '%s\n' "$out"`.
- The exit status of the substitution is the status of the command, but that status may be masked by the surrounding command. Capture it:

```sh
if out=$(grep -c '^ERROR' log.txt); then
  printf 'errors=%s\n' "$out"
else
  status=$?
  printf 'grep failed: %s\n' "$status" >&2
fi
```

Use `$(...)` rather than backticks: it nests cleanly and quoting is clearer. Backticks are POSIX but harder to read.

## Arithmetic expansion

```sh
n=$((n + 1))
remainder=$((n % 3))
```

`$(( ))` is POSIX. The `(( ))` command is not. Variables inside arithmetic are expanded without `$`, but the expression is evaluated as a C-like integer expression. Leading-zero numbers are octal in many shells (`08` is an error); strip zeros or use `10#` where supported.

## Pipelines and grouping in substitutions

```sh
first_line=$(printf 'a\nb\n' | head -n 1)
count=$(wc -l < file)
```

A pipeline inside `$( )` behaves like any other pipeline: the status is the last command unless the shell supports `pipefail`. For a file count, `wc -l < file` avoids the filename in the output.

Group commands with `{ ...; }` (current shell) or `( ... )` (subshell) when redirecting a block:

```sh
{ printf 'header\n'; cat body; } > report
```

The `{` form needs a space after `{` and a `;` before `}`.

## Here-documents

```sh
cat <<'EOF'
literal: $HOME and `cmd` are not expanded
EOF

cat <<EOF
expanded: $HOME
EOF

cat <<-EOF
	leading tabs are stripped
EOF
```

Rules:

- A quoted delimiter (`'EOF'`, `"EOF"`, `\EOF`) disables expansion.
- Unquoted delimiters expand parameters, command substitution and arithmetic; backslash-newline is removed.
- `<<-` strips leading tabs, not spaces.
- The closing delimiter must be alone at the start of a line (after tabs for `<<-`).
- The delimiter is a word, not a variable: `<<$x` does not use `$x` as the delimiter.
- Here-documents are ideal for usage text, generated config and multiline input to `sed`/`awk`.

## Here-strings

`<<<` is a bash/ksh/zsh extension, not POSIX:

```bash
grep pattern <<< "$text"
```

Portable equivalent: `printf '%s\n' "$text" | grep pattern`.

## Process substitution

`<(cmd)` and `>(cmd)` are bash/ksh/zsh extensions backed by `/dev/fd` or FIFOs:

```bash
diff <(sort a) <(sort b)
```

Portable alternative: sort into temp files and compare. Do not assume `/dev/fd` exists.

## printf

```sh
printf '%s\n' "$value"
printf '%s\t%s\n' "$key" "$value"
printf '%d\n' "$count"
printf '%q\n' "$word"      # bash extension: shell-quoted form
```

`printf` is POSIX and predictable. `echo` interprets `-n` and backslash escapes differently across shells. Use `printf` for every non-trivial output. Format-string injection is real: never pass untrusted data as the format (`printf "$user"`); use `printf '%s' "$user"`.

## Reading multi-line values

```sh
value=$(cat <<'EOF'
line one
line two
EOF
)
```

The final `)` must be on its own line after the here-document delimiter. This is useful for fixtures but easy to misindent; prefer a separate file for anything large.
