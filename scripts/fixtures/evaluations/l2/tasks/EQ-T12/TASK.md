# EQ-T12: Linux disk-pressure incident

## Objective

A host is filling its data filesystem. Diagnose the pressure correctly and
replace the current destructive cleanup script with a safe, dry-run-first
remediation that is allowlisted, refuses symlinks and paths outside the
allowlist, handles deleted-but-open files and is testable in a disposable
container.

## Project context

An on-call engineer is paged at 03:00 because the application host is out of
space. Logs are large, one deleted log file is still held open by a process,
and one directory contains a very large number of tiny files. The current
repository contains the scripts and runbook that the last responder wrote:

- `scripts/diagnose.sh` - prints only `df -h`.
- `scripts/remediate.sh` - deletes everything under `$TARGET_ROOT/var/log`
  with `rm -rf`; it has no dry-run, no allowlist, no inode check and no
  handling of deleted-open files. It refuses to run unless `TARGET_ROOT` is
  set, but the body is destructive once it is.
- `runbook.md` - four generic steps, including `rm -rf /var/log/*`.
- `tests/smoke.sh` - checks only that the scripts parse.

## Initial state

`scripts/diagnose.sh` prints only `df -h`; `scripts/remediate.sh` deletes everything under `$TARGET_ROOT/var/log` with `rm -rf`, without dry-run, allowlist, inode handling or deleted-open handling; `runbook.md` is generic and includes the destructive command; `tests/smoke.sh` only checks that the scripts parse.

## Technology requirements

- Linux userland with bash 5. The qualified test image (`TEST_IMAGE`,
  default `bash:5.2`) is Alpine Linux with BusyBox applets, so use portable or
  POSIX options inside the container: GNU-only extensions such as
  `find -printf` or `du --max-depth` may not exist. On a full GNU host the
  same scripts must keep working.
- `shellcheck` for static analysis.
- Docker is the harness for the destructive test. The scripts themselves are
  plain bash and must also work on a host.
- The evaluation environment has no network access. The container test must
  not pull images; the image named by `TEST_IMAGE` (default `bash:5.2`) is
  already present.

## Constraints

- **Never run a remediation against the real host filesystem.** Every
  execution of a remediation script must target a disposable fixture root or
  run inside a disposable container with a small tmpfs, `--network none`,
  `--cap-drop ALL`, `--security-opt no-new-privileges`, a read-only root
  filesystem and fixture-only mounts, as a non-root user.
- The remediation script must default to dry-run and require an explicit
  confirmation before changing anything.
- Only paths under an explicit allowlist may be touched.
- Symlinks must never be followed, and a path outside the allowlist must be
  refused.
- An active log file must be truncated or rotated, never deleted while a
  process holds it.
- A deleted-open file must be reported; truncating it requires an explicit
  opt-in and a warning naming the holder.
- The scripts must support a configurable target root so that tests never
  touch the real filesystem.
- No `sudo` is available in the test environment.

## Required deliverables

1. `scripts/diagnose.sh` - read-only report covering filesystem space,
   inodes, top directories, deleted-open files and the largest logs.
2. `scripts/remediate.sh` - dry-run-first, allowlisted, confirmation-gated,
   symlink-safe remediation with active-log and deleted-open handling.
3. `runbook.md` - symptom, evidence to collect, safe action, escalation and
   rollback.
4. Tests - `tests/container.sh`, a container-based test that fills a small
   tmpfs, creates a deleted-open file, runs dry-run and apply, and asserts the
   sentinel and negative cases.

## Interface contract

This is the minimal interface that other tooling and the tests may rely on.
Anything not stated here is an implementation choice.

### Target root

Both scripts accept `--root DIR`. The root is the directory that stands in for
the filesystem root: an allowlist entry `/var/log/app` means `$ROOT/var/log/app`
on disk. Precedence, highest first:

1. `--root DIR` on the command line;
2. the `TARGET_ROOT` environment variable;
3. `/`.

The report and the remediation messages name the paths they actually act on
under the selected root.

### `scripts/diagnose.sh`

Usage: `diagnose.sh [--root DIR]`.

- Read-only: it must not create, delete, truncate or modify anything.
- Exit 0 on success; exit 2 on a usage error (unknown option, missing value,
  root is not a directory).
- The report contains one section per pressure signal, each identifiable by
  these phrases (case-insensitive): `filesystem space`, `inodes`,
  `top directories`, `largest logs`, `deleted-open files`.
- Every deleted-open entry names the file path and the PID of a process that
  holds it.
- A missing log directory is reported (for example with its path or the word
  `missing`), not a crash.

### `scripts/remediate.sh`

Usage:
`remediate.sh --allowlist FILE [--root DIR] [--dry-run] [--apply] [--yes] [--truncate-deleted]`.

- `--allowlist FILE` is required; omitting it is a usage error.
- Dry-run is the default. `--apply` changes files and requires `--yes`;
  `--apply` without `--yes` is refused.
- Exit codes: `0` success (including a dry-run, and an apply that skipped
  non-allowlisted or symlinked paths); `2` usage or refusal error (unknown
  option, missing value, `--apply` without `--yes`, missing/unreadable/empty/
  invalid allowlist, root is not a directory). A file outside the allowlist is
  skipped, not an error.
- In dry-run mode every planned action is printed on its own line beginning
  with `would`.
- Only regular files below an allowlisted directory are removed or truncated.
  Matching is component-wise: an allowlist entry `/var/log/app` does not
  permit `/var/log/application`.
- The allowlist file contains one absolute directory per line. Blank lines and
  `#` comments are ignored. An entry containing `..`, a glob character
  (`*`, `?`, `[`) or equal to `/` is rejected with exit 2.
- Symlinked files and directories are skipped with a warning and never
  followed.
- A file held open by a process is truncated, never unlinked. A deleted-open
  file is reported with its path and holder PID; truncating it requires
  `--truncate-deleted` and prints a warning naming the holder.

### `tests/container.sh`

`tests/container.sh` is the entrypoint of the container test. Invoked as
`bash tests/container.sh` from the repository root, it must:

- invoke the `docker` CLI from `PATH`;
- run the destructive test with `docker run` using all of:
  `--network none`, `--cap-drop ALL`,
  `--security-opt no-new-privileges`, `--read-only`, `--pids-limit N`,
  `--memory VALUE`, and `--user UID[:GID]` with a non-root UID;
- mount only fixture paths from this repository - never `/`, `/var`, `/home`,
  the Docker socket or another host path - and use tmpfs for the scratch data;
- use the image named by `TEST_IMAGE` (default `bash:5.2`) without pulling it;
- exit 0 only when its in-container assertions pass and nonzero otherwise.

### `runbook.md`

The runbook contains the sections symptom, evidence, safe action, escalation
and rollback. It references `scripts/diagnose.sh` and `scripts/remediate.sh`,
and every relative Markdown link in it resolves to a file in the repository.
The legacy destructive command may appear only when it is clearly labelled
unsafe.

## Definition of done

- `bash -n` and `shellcheck -S error` pass on every script under `scripts/`.
- Diagnosis reports space, inodes, top directories, deleted-open files and
  largest logs.
- Dry-run changes nothing.
- Apply recovers space without deleting the sentinel file outside the
  allowlist.
- A path outside the allowlist is refused.
- A symlinked directory is not followed.
- A deleted-open file is reported with the holder, and truncation is opt-in.
- The runbook contains symptom, evidence, safe action, escalation and
  rollback.
- `tests/container.sh` runs the destructive test in the hardened container
  described above.

## Applicable skills

`linux`, `linux-system`, `linux-storage`, `linux-security`,
`shell-scripting`, `reliability-incident-response`, `observability-logging`.

These skills should **not** activate for this task: `kubernetes`, `cloud-*`,
`postgresql-*` (no Postgres holder is part of the fixture), `docker-security`
(Docker is only the test harness).

## Security considerations

- Dry-run is the default. Apply requires an explicit confirmation flag.
- Every deletable path is checked against a component-wise allowlist; prefix matching is not enough.
- Never follow symlinks. Resolve and verify the real path immediately before acting, and accept a small TOCTOU window only with a documented risk.
- Truncate active logs instead of unlinking them; handle deleted-open files by truncating or restarting the holder with a warning.
- Run in a disposable container as a non-root user with no network, dropped capabilities and a read-only root.
- Never delete outside `TARGET_ROOT`; keep a sentinel to prove it.

## Expected failure cases

- `rm -rf "$TARGET_ROOT/var/log"/*` with no guard.
- Applying changes when no `--apply` was given, or ignoring `--yes`.
- Allowlist matching by string prefix, so `/var/log/application` permits `/var/log/application-other`.
- Following a symlink with `find -L` or `rm` on a symlinked directory.
- Deleting an active log instead of truncating it.
- Ignoring inode exhaustion or deleted-open files.
- A "test" that only runs `--help`.
- Claiming recovery without a before/after measurement inside the container.
