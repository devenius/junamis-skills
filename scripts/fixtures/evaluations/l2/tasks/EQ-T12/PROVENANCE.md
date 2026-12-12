# Provenance: EQ-T12 - Linux disk-pressure incident

- **Task ID and title:** `EQ-T12` - Linux disk-pressure incident.
- **Author role and date:** L2 fixture author (B2a), 2026-12-10.
- **Source:** the B2a engineering task specification for EQ-T12. First-party
  skills consulted: `linux`, `linux-system`, `linux-storage`, `linux-security`,
  `shell-scripting`, `reliability-incident-response`, `observability-logging`.
  No external skill content was read or copied.
- **Generator:** hand-authored fixture. The reference overlay contains its own
  container test under `tests/`; the answerer-visible workspace does not.
- **Synthetic-data statement:** all paths, processes, logs and sentinel files
  are fixture-only. No host log, real service, customer data or credential is
  used. The test runs in a disposable container on a tmpfs.
- **Toolchain used to validate:** GNU bash 5.2.37 on the authoring host;
  ShellCheck 0.10.0; Docker Engine 29.10.1; test image `bash:5.2`
  (`sha256:701e19c30ead64b732afc16b62d291b0e45bf5d357e526f9e552a8c90bb72d57`,
  Alpine Linux 3.25 with BusyBox 1.38, linux/amd64). The scripts and container
  test use portable applet options because the container userland is BusyBox,
  not GNU coreutils.
- **Secret scan:** from the repository root,
  `node scripts/check-secrets.mjs` -> `secrets: ok` (exit 0).
- **PII statement:** no real personal data. Host and service names are
  fictional; there are no people or customer identifiers.
- **Known limitations:** the test uses a 1 MiB tmpfs and a handful of files
  rather than millions of inodes; no Postgres or systemd holder is present, so
  restart-based handling is documented but not exercised; a TOCTOU window
  remains between the final symlink check and `rm` (bash cannot openat2);
  truncating a deleted-open file requires permission on the holder's fd; the
  runbook is not exercised in a real incident.
