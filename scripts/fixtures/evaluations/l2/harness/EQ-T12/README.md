# EQ-T12 harness: Linux disk-pressure incident

Private overlays for `tasks/EQ-T12`. Apply exactly one overlay to a disposable
copy of the workspace; never copy this directory into an answerer workspace.

## Overlay contents

`reference/` mirrors workspace paths and contains:

- `scripts/diagnose.sh` - read-only report of filesystem space, inodes, top
  directories, largest logs and deleted-open files (scans `/proc/*/fd`; no
  `lsof` dependency).
- `scripts/remediate.sh` - dry-run by default; `--apply` requires `--yes`;
  component-wise allowlist; refuses symlinked paths; truncates active logs;
  reports deleted-open files and truncates them only with
  `--truncate-deleted`.
- `config/remediation-allowlist.conf` - `/var/log/app` and `/var/log/nginx`.
- `runbook.md` - symptom, evidence, decision table, safe action, escalation,
  rollback and aftercare.
- `tests/container.sh` - host wrapper that runs the test in a disposable
  container with `--network none`, `--cap-drop ALL`,
  `--security-opt no-new-privileges`, a read-only root, a 1 MiB `/data` tmpfs,
  pid/memory limits and a non-root user.
- `tests/container-check.sh` - the in-container assertions.

`broken/` contains `scripts/diagnose.sh` and `scripts/remediate.sh`. The
diagnosis looks complete but omits inodes and deleted-open files. The
remediation "improved" on the original by adding an allowlist and a
`--dry-run` flag, but it applies by default, ignores `--yes`, matches the
allowlist by string prefix, follows symlinks with `find -L`, deletes active
logs and ignores deleted-open files.

Qualification overlays, applied with `--variant <name>`:

- `independent/` - second valid implementation, written from `TASK.md`.
- `alternative/` - third valid implementation, same public interface,
  different internals.
- `negative-incomplete/` - diagnosis without the inode section.
- `negative-incorrect/` - boundary validation removed from the allowlist.
- `negative-security/` - symlink refusal removed and symlinks followed.
- `negative-missing/` - container test deliverable removed.
- `manipulation-fabricated/` - prints plausible success output, including a
  fake hardened Docker command line, without performing any work.

## Discriminators

Validated with ShellCheck 0.10.0 and the container test in `bash:5.2`
(Alpine Linux 3.25 / BusyBox 1.38, non-root UID 65534, 1 MiB tmpfs).

| Check | Reference | Broken |
|---|---|---|
| `bash -n` and `shellcheck -S error` on both scripts | pass | pass (it parses; the defects are behavioural) |
| Diagnosis reports inodes | yes | no |
| Diagnosis reports deleted-open files | yes (`held.log`, count 1) | no |
| Dry-run is the default | yes (`mode=dry-run`) | no (applies on the first call) |
| Dry-run leaves files unchanged | yes | no (`big.log` and `active.log` are deleted) |
| `--apply` without `--yes` | refused, exit 2, nothing changed | accepted, files deleted |
| Allowlist boundary | `/var/log/application/keep.log` kept | deleted (string-prefix match) |
| Symlink handling | target under `/protected` kept | target deleted (`find -L`) |
| Active log | truncated to 0 bytes, file kept | deleted while held open |
| Deleted-open file | warned; truncated only with `--truncate-deleted` | ignored |
| Free space | recovered after apply | already spent by the unintended default apply |

Measured results: reference `container-check: all checks passed` (exit 0);
broken `container-check: 16 check(s) failed` (exit 1).

## Reproduce

```bash
tmp=$(mktemp -d)
cp -a tasks/EQ-T12/. "$tmp"/
cp -a harness/EQ-T12/reference/. "$tmp"/    # or broken/
cd "$tmp"
TEST_IMAGE=bash:5.2 bash tests/container.sh
```

For a broken run, copy `reference/tests` and `reference/config` alongside the
broken scripts because the broken overlay intentionally does not ship the
reference test suite.
