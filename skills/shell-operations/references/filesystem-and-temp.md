# Filesystem and temporary files

## Temporary files

```sh
umask 077
tmp=$(mktemp -d) || exit 1
trap 'rm -rf -- "${tmp:?}"' 0 1 2 15
work="$tmp/work"
mkdir -- "$work"
```

Rules:

- Create with `mktemp`, not a predictable name such as `/tmp/job.$$`. Predictable names allow symlink and pre-creation attacks.
- `mktemp` is widely available but not part of POSIX; verify flags on the target (`-d`, `-t`, template rules differ).
- Set `umask 077` first so files start private.
- Respect `TMPDIR` if the project expects it; otherwise use the platform default.
- Register cleanup before creating anything, and guard the variable with `${tmp:?}` so an empty value cannot expand to `/` or the current directory.
- Cleanup must be idempotent: it may run after partial creation, twice, or after a signal.
- Never remove a directory you did not create.

## Filenames are arbitrary bytes

Safe assumptions:

- A filename may contain spaces, tabs, newlines, quotes, backslashes, glob characters, a leading dash, or invalid UTF-8.
- Therefore: quote every expansion, use `--` before operands, never parse `ls`, never assume one line equals one file.

```sh
find . -type f -exec chmod 0644 -- {} +
find . -type f -print0 | xargs -0 -r -- command
while IFS= read -r line; do ...; done < text-file
```

`-print0` and `xargs -0` are POSIX.1-2024 but absent from older systems; `-exec ... {} +` is the portable aggregation form.

## Globbing safely

```sh
set -f                    # disable globbing
for f in "$dir"/*; do      # or deliberate glob
  [ -e "$f" ] || continue  # no match leaves the literal pattern
done
```

- Quote globs you do not want expanded; leave them unquoted when you do.
- `.*` may include `.` and `..` in some shells; skip them explicitly.
- `nullglob` and `failglob` are bash/zsh options, not POSIX.

## `rm` and other destructive utilities

```sh
target=${TARGET:?TARGET is required}
case $target in
  /|"$HOME"|"") printf 'refusing: %s\n' "$target" >&2; exit 2 ;;
esac
resolved=$(cd -- "$target" && pwd -P) || exit 2
printf 'target: %s\n' "$resolved"
[ "${CONFIRM:-0}" = 1 ] || { printf 'set CONFIRM=1 to proceed\n' >&2; exit 1; }
rm -rf -- "$resolved"
```

- `rm -rf -- "$dir"` is safer than `"$dir/"` or `"$dir"/*`: no glob, no trailing-slash surprises, and `--` stops option parsing.
- Resolve symlinks (`pwd -P`) and validate the real path.
- Refuse `/`, empty, `$HOME`, a mount point, and paths outside an expected prefix.
- A dry run lists the resolved target and every file that would go.
- Quarantine (move to a dated trash directory) when recovery matters.
- `rm -i` cannot protect a non-interactive script.
- `find ... -delete` is not POSIX; prefer `-exec rm -- {} +`.

## Dry run

```sh
run() {
  if [ "${DRY_RUN:-0}" = 1 ]; then
    printf 'would run:'; printf ' <%s>' "$@"; printf '\n'
  else
    "$@"
  fi
}
run rm -rf -- "$resolved"
```

Print with `printf '<%s>'`, not `eval`, so odd characters remain visible and inert. Use the same function for the real path so the plan and execution cannot diverge.

## Idempotency

- `mkdir -p`, `install -d` where available.
- Check existence before creating; atomic `mv` within a filesystem.
- Write to a temp file in the same directory and `mv` into place.
- Use a lock or marker with an owner and a stale policy.
- Test by running twice and comparing state.

## Permissions and ownership

- `umask` controls new files; do not rely on the caller's.
- Secrets should be `0600` in a `0700` directory.
- `chmod`/`chown` need `--` and validated paths.
- Running as root magnifies every mistake; drop privileges where possible.
- Read-only filesystems, `noexec` mounts and immutable files change what "success" means; detect rather than assume.

## Disk and capacity

- Check free space before writing large output.
- Avoid writing unbounded logs; rotate or cap.
- A full disk turns partial writes into corrupt state; write temp then rename.
