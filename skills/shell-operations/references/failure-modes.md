# Failure modes

## Error-policy failures

| Symptom | Cause | Fix |
|---|---|---|
| Script continued after a failure | `set -e` exception: `if`, `&&`, `||`, `!`, non-final pipeline | Check status explicitly |
| Script exited on an expected failure | `grep` no match, `diff` differences, `pipefail` + SIGPIPE | Put it in `if`; capture status; allow 141 deliberately |
| `set -u` aborted on optional input | Unset variable or no positional parameters | `"${var:-}"`, `"${1:-}"` |
| `pipefail` unsupported | dash or another POSIX shell | Guard with `if (set -o pipefail) 2>/dev/null` |
| Exit code lost | Cleanup trap returned 0 | Save `$?`, `exit "$status"` |
| Status wrapped | `exit 256` becomes 0 | Keep status in 0-255 |

## Cleanup failures

- Trap set after the temp dir was created.
- Trap overwritten by a later `trap`.
- `exec` before cleanup, which replaces the shell.
- SIGKILL, power loss, or a stuck child.
- Cleanup path empty or wrong: `${tmp:?}` prevents the worst case.
- Cleanup not idempotent, failing on a second run.

## Pipeline and process failures

- `cmd | while read` loses state in a subshell.
- `cmd | tee log` returns tee's status.
- A background child is orphaned when the script exits.
- `wait` returns the status of a different child.
- PID reuse: a stored PID now belongs to another process.
- `kill -- -PGID` kills unrelated processes.
- A process ignores TERM; a timeout must escalate to KILL after a grace period.

## `xargs` failures

- Filenames with spaces, quotes or newlines split incorrectly.
- Empty input still runs the command once without `-r`.
- Exit status 123/124/125 is mistaken for success.
- `-P` parallel output interleaves and failures are aggregated.

## Filesystem failures

- `rm -rf "$dir/"` with an empty or symlinked `dir`.
- Glob expanded before validation (`rm -rf $dir/*`).
- Race between check and use (TOCTOU): another process replaces the path.
- Temp file world-readable or predictable.
- Disk full during write leaves a partial file.
- Permission denied halfway through a recursive change.

## Signal failures

- INT/TERM trapped but not re-raised, so Ctrl-C appears ignored.
- Trap runs but children keep running.
- Cleanup waits forever on a child.
- HUP closes the terminal while output is pending.

## Recovery protocol

1. Stop. Do not re-run a destructive step blindly.
2. Capture state: exit status, last output, files created, processes still running (`ps`), locks.
3. Determine whether the operation is idempotent; if not, restore from backup or quarantine.
4. Reproduce in a throwaway directory with `sh -x` or `bash -x`.
5. Fix the guard or the status handling, then re-test success, failure, interrupt and re-run.
6. Report what was executed, what was rolled back, and what remains uncertain.
