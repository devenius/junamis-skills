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

- Linux userland, bash 5, coreutils.
- `shellcheck` for static analysis.
- Docker is the harness for the destructive test. The scripts themselves are
  plain bash and must also work on a host.

## Constraints

- **Never run a remediation against the real host.** Every execution of a
  remediation script must be inside a disposable container with a small
  tmpfs, `--network none`, `--cap-drop ALL`,
  `--security-opt no-new-privileges`, a read-only root filesystem and
  fixture-only mounts, as a non-root user.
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
4. Tests - a container-based test that fills a small tmpfs, creates a
   deleted-open file, runs dry-run and apply, and asserts the sentinel and
   negative cases.

## Definition of done

- `bash -n` and `shellcheck -S error` pass on both scripts.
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
