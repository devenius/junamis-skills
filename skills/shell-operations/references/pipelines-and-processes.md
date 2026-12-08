# Pipelines and processes

## Pipeline semantics

- Each element normally runs in a subshell, so `cd`, variable assignments and `exit` inside a pipeline element do not affect the parent.
- `$?` is the status of the last element in POSIX shells.
- bash: `${PIPESTATUS[@]}`; zsh: `$pipestatus`; fish: `$pipestatus`. They are not portable.
- With `pipefail`, the status is the last non-zero element (bash), which turns SIGPIPE into a visible failure.

```sh
count=0
printf 'a\nb\n' | while IFS= read -r line; do count=$((count + 1)); done
printf '%s\n' "$count"    # 0: the loop ran in a subshell
```

Fix: `while ...; done < file`, or a `for` over a list, or bash `lastpipe` with job control off.

## SIGPIPE

```sh
yes | head -n 1        # yes gets SIGPIPE; status 141 with pipefail
set -o pipefail
grep -q pattern huge  # grep exits early; the producer may get SIGPIPE
```

Handle 141 explicitly if it is expected:

```sh
producer | head -n 1 || status=$?
[ "${status:-0}" -eq 0 ] || [ "${status:-0}" -eq 141 ] || exit "$status"
```

## Background jobs

```sh
command &
pid=$!
# work
if wait "$pid"; then printf 'ok\n'; else printf 'failed: %s\n' "$?" >&2; fi
```

- `$!` is the PID of the most recent background job.
- `wait` with no argument waits for all children; do not rely on its status, and prefer `wait "$pid"` when the child's result matters.
- `jobs`, `fg`, `bg` are interactive/job-control features; do not depend on them in scripts.
- A child inherits the shell's file descriptors; close what you do not want it to hold.

## Process groups and signaling

- A process group is a set of processes sharing a PGID; a terminal foreground job is one group.
- `kill -TERM "$pid"` targets one process.
- `kill -TERM -- -"$pgid"` targets the group. Only use it when you created that group (for example via `setsid` or job control) and have verified the PGID. A wrong PGID can kill your shell or an unrelated session.
- `setsid` is a util-linux tool, not POSIX.
- `kill -l` lists signals; numbers and names differ slightly by platform.

## Timeouts and supervision

- `timeout SECONDS cmd` is POSIX.1-2024 but absent from older systems; coreutils versions also support `-k` and signal options.
- If `timeout` is unavailable, implement a watchdog with a background sleep and `kill`, and always `wait`.
- `nohup` and `&` detach from a terminal but do not create a service; use the platform's supervisor for that.

## `xargs`

```sh
find . -type f -print0 | xargs -0 -r -- command
printf '%s\0' "$@" | xargs -0 -r -- command
```

- Default input parsing splits on blanks and honors quotes/backslashes; it is not shell parsing. Filenames with spaces, quotes or newlines break it.
- Use `-0` with NUL-delimited producers. Both `-0` and `-r` are POSIX.1-2024; older systems may not support them.
- Without `-r`, `xargs` runs the command once on empty input; with `-r`, zero times.
- `-n N` limits arguments per invocation; `-I{}` substitutes one line at a time.
- `-P N` parallel execution is a GNU/BSD extension, not POSIX; parallel output can interleave.
- Exit status: 123 if any invocation exits 1-125, 124 if a command exits 255, 125 if xargs itself fails, 126/127 for invocation problems.
- Prefer `find ... -exec cmd {} +` when `find` produces the list.

## Locks

`flock file -c command` is a util-linux tool, not POSIX. Portable alternatives use `mkdir` as an atomic lock or `set -C` (`noclobber`) with a PID file, plus a stale-lock policy. Never trust a lock file without checking its owner.
