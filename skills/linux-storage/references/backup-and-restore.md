# Backup design and restore drills

## When to load this reference

Load when you must design or review a backup, choose full versus incremental, set retention, encrypt a repository, or prove that a restore works. It is tool-neutral; commands appear only where a detected tool has a documented interface. It does not define database-consistent backup semantics.

## Start from recovery, not from the job

| Question | Record |
|---|---|
| What data must be recoverable? | Paths, volumes, configuration, keys, metadata |
| What loss is tolerable? | RPO: maximum acceptable data loss |
| How long may recovery take? | RTO: maximum acceptable downtime |
| What destroys the primary? | Disk, host, site, ransomware, operator error, credential loss |
| Who restores, and from where? | Named operator, access path, repository location |
| How is success proven? | Restore test, integrity check, application check |

A backup job without an RPO/RTO and a restore test is a hypothesis, not a control.

## Scope layers

| Layer | Included | Owner |
|---|---|---|
| Data files | Application data, uploads, documents | Application / storage |
| Configuration | `/etc`, unit files, package selections, firewall and SSH policy | Host owner |
| Identity and keys | Host keys, TLS keys, LUKS headers, backup repository keys | Security owner |
| Metadata | Ownership, permissions, ACLs, xattrs, SELinux labels, timestamps | Storage owner |
| Database | Consistent dump or snapshot plus logs | Database owner |
| Container/VM | Volumes, images, runtime configuration | Platform owner |

Exclude caches, temporary files, sockets and regenerable artifacts, but record the exclusion so a restore does not silently miss data.

## Backup model

| Type | Use | Cost |
|---|---|---|
| Full | Baseline, simple restore | Storage and time |
| Incremental | Frequent changes | Restore chain complexity |
| Differential | Middle ground | Growing restore chain |
| Snapshot | Fast point-in-time, rollback aid | Same storage; not off-host |
| Replication | Fast failover | Replicates deletion and corruption |
| Archive | Long retention, compliance | Retrieval time and format risk |

3-2-1 as a starting point: at least three copies, on two media or systems, with one off-host. Adapt to the risk; a second copy on the same array is not a second copy.

Rules:

- A snapshot on the same volume or pool is lost with it. It shortens rollback, not disaster recovery.
- RAID is availability, not backup.
- Replication copies mistakes. Keep an independent, immutable or offline copy for ransomware and deletion.
- Test restores from the same repository and credentials an operator would use in an incident.
- Keep the backup tool version and repository format documented; an old repository may need an old client.

## Encryption and key custody

| Decision | Requirement |
|---|---|
| Encrypt at rest | Repository encryption with a key stored separately from the backup |
| Key loss | Documented recovery: escrow, offline copy, or split custody |
| Key rotation | Re-encrypt or re-key procedure and tested access |
| Restore host | Can it obtain the key without the failed host? |
| Access control | Least privilege; restore credentials not used for routine writes |
| Audit | Who read or restored what, and when |

A backup encrypted with a key stored only on the failed host is unrecoverable. Test key retrieval from a second location.

## Repository, key and verification workflow

The same questions apply whether the repository is restic, Borg or an rclone remote. Record an answer for each repository.

| Step | Record | Failure if skipped |
|---|---|---|
| Repository identity | URL or path, format/version, provider, region, owner | Restoring from the wrong or stale repository |
| Credentials | Password file or command, never an inline secret; who can read it | Secret leaked through shell history or a process list |
| Key custody | Offline copy of the repository key or passphrase, stored apart from the data | Repository unreadable after host loss |
| Write protection | Append-only mode or object-lock/immutability window, with separate credentials | Ransomware or a bad prune destroys every copy |
| Integrity check | Scheduled check, including a data read where the tool supports it | Silent corruption found only during a restore |
| Restore verification | Latest restore date, target, elapsed time, checksum and application check | A green job that cannot restore |

Tool-specific notes:

- **restic** (0.20.0, released 2026-11-19): the password comes from `RESTIC_PASSWORD`, `--password-file` or `--password-command`; the repository from `RESTIC_REPOSITORY` or `--repository-file`. Losing the password makes the data unrecoverable. `forget --prune` can destroy data, so protect the repository with append-only mode or immutable storage.
- **Borg** (1.4.5, released 2026-07-18): initialise with `borg init --encryption=<mode>`; the passphrase comes from `BORG_PASSPHRASE` or `BORG_PASSCOMMAND`. The key lives in the repository (`repokey`) or the home directory (`keyfile`); export it and keep an offline copy. `borg delete` does not reclaim space until `borg compact`. A remote repository should be served with `borg serve --restrict-to-path`.
- **rclone** (1.76.0, released 2026-11-06): one binary with many backends, configured in `rclone.conf`. The `crypt` backend encrypts data (NaCl SecretBox) and names (AES-256-EME) and derives keys with scrypt. `rclone.conf` obscures but does not strongly protect secrets, so enable configuration encryption. The crypt password and salt are the only way to decrypt existing data, and changing them does not re-encrypt old objects.

`rclone sync` deletes files at the destination to match the source. Use `--dry-run`, filters and `copy` instead of `sync` unless mirroring is intended.

## Retention

Define by recovery need, not by disk space alone:

- Daily for recent accidental deletion.
- Weekly for longer regression.
- Monthly or archive for compliance or slow discovery.
- Immutable or offline copies for ransomware.
- Documented deletion date for personal data and secrets.

Retention must match the restore chain: deleting a needed incremental breaks the chain.

## Restore drill

```text
[ ] Choose a representative dataset, not the smallest file
[ ] Restore to an isolated path or host, never over production
[ ] Use the documented credentials and tool version
[ ] Measure elapsed time and compare with RTO
[ ] Verify file count, size, checksums where available
[ ] Verify ownership, permissions, ACLs, xattrs, labels
[ ] Start the application against the restored copy where safe
[ ] Record the result, gaps and remediation owner
```

Tool examples, only when the detected tool matches:

```bash
restic snapshots
restic check
restic check --read-data
restic restore latest --target /restore/staging

borg list <repo>
borg check <repo>
borg extract <repo>::<archive> --target /restore/staging
borg key export <repo> /secure/offline/borg-key.txt

rclone check <source> <remote>:<path>
rclone cryptcheck <remote>:<path> <crypt-remote>:<path>
rclone copy --dry-run <source> <remote>:<path>
```

`restic check` validates repository structure and metadata; `--read-data` additionally reads all pack data. `borg check` verifies repository and archive consistency, and `borg key export` is how the key is recovered if the local copy is lost. `rclone check` compares hashes where the backend supports them; `cryptcheck` compares decrypted content of an encrypted remote. None of these proves that the application can use the restored files. `rsync -aHAX` preserves ACLs, xattrs and hard links but needs compatible filesystems and privileges. Confirm flags against the installed version.

## Restore verification table

| Check | Evidence |
|---|---|
| Completeness | File count and total size against the source manifest |
| Integrity | Checksums or repository check output |
| Ownership | UID/GID and names match the intended target |
| Permissions | Mode, ACLs, xattrs, SELinux/AppArmor labels |
| Application | Service starts and a representative read succeeds |
| Time | Start/end timestamps and elapsed duration |
| Gaps | Files, versions or metadata that could not be restored |

Do not report a restore as successful from a job log. Report the restored target, the checks, and what was not exercised.

## Failure and escalation

| Failure | Response |
|---|---|
| Repository unavailable | Use the secondary copy; do not delete the primary repository |
| Key unavailable | Escalate to key custodian; do not attempt brute force |
| Restore chain broken | Restore the last complete full plus available incrementals; accept the RPO gap |
| Restored data corrupt | Re-restore from an older point; check storage and repository health |
| Restore too slow | Measure the bottleneck, then adjust media, parallelism or scope |
| Restore overwrites production | Stop, preserve evidence, restore from a known-good copy, and record the incident |

## Boundaries

- Database consistency, point-in-time recovery and replication belong to the database skills.
- Provider snapshot policy, cross-region replication and volume encryption belong to `cloud` or `devops-infrastructure`.
- Secret and key lifecycle belongs to `security-secrets`; this reference only requires that keys survive the primary host.
- Incident command and communication belong to `reliability-incident-response`.

## Sources

Opened 2026-12-08; backup-tool pages opened 2026-12-09.

- restic documentation 0.20.0: repository, backup, restore, check, encryption. https://restic.readthedocs.io/en/stable/
- BorgBackup 1.4.5 documentation: repository initialisation, encryption modes, key export, check and compact. https://borgbackup.readthedocs.io/en/stable/
- Rclone 1.76.0 documentation: backends, configuration encryption, `check`, `copy` versus `sync`. https://rclone.org/docs/
- Rclone `crypt` backend: data and name encryption, scrypt key derivation, password change limits. https://rclone.org/crypt/
- `cryptsetup(8)`, man-pages: LUKS header backup and restore for encrypted volumes. https://man7.org/linux/man-pages/man8/cryptsetup.8.html
- `fstab(5)`, man-pages: mount configuration that must be backed up with the system. https://man7.org/linux/man-pages/man5/fstab.5.html
- `findmnt(8)`, util-linux man-pages: verifying restored mounts. https://man7.org/linux/man-pages/man8/findmnt.8.html
