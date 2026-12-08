# Volume backup, restore and runtime recovery

## When to load this reference

Load when a container owns state in a volume, when you need a restore drill rather than a backup job, when a runtime change needs a rollback, or when disk pressure tempts someone to prune. A backup is not evidence until a restore has produced usable data.

## Volume model

| Type | Created by | Survives container removal | Backup implication |
|---|---|---|---|
| Named volume | `docker volume create`, Compose `volumes:`, or `--mount`/`-v` with a name | Yes | The normal stateful case; address it by name |
| Anonymous volume | Image `VOLUME` or a mount with no name | Yes, unless the container is removed with `--rm` | Harder to track; record the volume ID before removal |
| Bind mount | Host path in `--mount` or `-v` | Yes, because it is host data | Back up with host tools and host policy |
| `tmpfs` | `--tmpfs` or `--mount type=tmpfs` | No | Not durable; never use for data that must survive |

Volumes are stored under Docker's data root, but the mountpoint is an implementation detail. Address the volume by name and read its mountpoint from `docker volume inspect` when a host tool needs a path.

## Consistency ladder

Choose the strongest method the workload supports:

1. **Application-native backup or export** — the engine or application quiesces writes and produces a consistent dump. Preferred for databases and queues.
2. **Stop, then copy** — stop the container, copy the volume, start it again. Simple and consistent, at the cost of downtime.
3. **Filesystem snapshot** — snapshot the backing filesystem or volume while the application is quiesced or after a flush. Confirm the snapshot is crash-consistent for the application.
4. **Live file copy** — copy while the application writes. Last resort; expect torn files, partial transactions and an unverifiable restore.

A tar of a live database directory is not a database backup. The files can be internally inconsistent even when the copy succeeds. Use the application's documented backup mechanism and then copy the resulting artefact.

## Backup procedure

Use a helper container that mounts the source volume read-only and a destination directory read-write. Pin the helper image by digest; do not pull a mutable tag at backup time.

```text
docker run --rm \
  --mount type=volume,src=<source-volume>,dst=/data,readonly \
  --mount type=bind,src=<host-backup-dir>,dst=/backup \
  <pinned-helper-image> \
  tar -C /data -czf /backup/<name>-<timestamp>.tar.gz .
```

Rules:

- Record the volume name, container, image digest, application version, timestamp, archive checksum and the operator.
- Copy the archive off the host. A backup on the same disk or the same host is not disaster recovery.
- Encrypt archives that contain credentials, personal data or regulated data; protect the key separately from the archive.
- Keep enough history to cover the rollback and audit window, and test that old archives are still readable with the current tooling.
- Do not back up a volume by copying the Docker data root while the daemon is running unless the storage driver and application semantics explicitly support it.

## Restore procedure

Restore to a **staging volume**, verify, then switch the workload. Never overwrite the only copy of production data as the first step.

1. Create a new volume with a distinct name.
2. Extract the archive into the new volume with a helper container:

   ```text
   docker run --rm \
     --mount type=volume,src=<new-volume>,dst=/data \
     --mount type=bind,src=<host-backup-dir>,dst=/backup,readonly \
     <pinned-helper-image> \
     tar -C /data -xzf /backup/<archive>
   ```

3. Correct ownership and permissions for the runtime UID and any user-namespace mapping.
4. Validate with the application: start a disposable container against the staging volume, run the application's integrity check, compare row counts, checksums or a known record.
5. Stop or drain the production container and point it at the restored volume.
6. Verify health and a real read/write path before removing the old volume.
7. Keep the old volume and the archive until the retention window closes.

The archive produced above is rooted at `.` and restores with `-C /data` alone. The documented Docker example archives a named top-level directory and restores with `tar ... --strip 1`; adjust `--strip` to the archive layout, because blindly stripping a component can flatten the tree.

Ownership pitfalls:

- Tar preserves numeric ownership. An archive created from a different UID, host or user namespace can restore files that the runtime user cannot read.
- With `userns-remap`, the container UID maps to a high host UID. Restoring as host root produces the wrong owner.
- Correct ownership deliberately after extraction; do not solve it with world-writable permissions.

## Rollback of a runtime change

Keep the previous configuration and image digest. The rollback sequence is:

1. Confirm the failing change and the known-good digest.
2. Stop accepting new work or drain the container.
3. Recreate from the previous digest and the saved resource, log, mount and security configuration.
4. Verify health, logs, resource use and one real request.
5. Verify data compatibility. A schema or volume-format change may make the old image unable to read the new data; state that boundary before rolling back.
6. Retain the failed configuration for diagnosis; do not delete it during the incident.

Security options are creation-time. Some resource settings can be changed with `docker update`, but a changed limit still needs verification; log-driver and mount changes generally require a recreate. `docker update` does not turn a privileged or misconfigured container into a hardened one.

## Prune safety

| Command | What it removes | Review before running |
|---|---|---|
| `docker system prune` | Stopped containers, unused networks, dangling images, unused build cache | Confirm no stopped container is needed for evidence or rollback |
| `docker system prune -a` | The above plus all images without at least one container | Confirm the rollback digest and base images are retained elsewhere |
| `docker system prune --volumes` | Adds anonymous volumes not used by a container | Confirm no anonymous volume holds needed state |
| `docker system prune -a --volumes` | All of the above | Treat as destructive; get explicit approval and a backup |
| `docker volume prune` | All unused volumes, including named ones | List volumes and confirm each is backed up or disposable |
| `docker builder prune` | Build cache only | Safe for data, but slows the next build |

Use `--filter until=<duration>` or `label=<key>=<value>` to narrow scope where the objects are labelled. A filter reduces the blast radius; it does not replace a listing.

## Recovery after host reboot

- A container with `always` or `unless-stopped` should return after the daemon starts; confirm the restart policy and the daemon's own enablement.
- Named volumes persist across reboot. Bind mounts depend on the host mount being present before the container starts; with `-v`, a missing host path can be created as an empty directory and the container writes into it.
- Check the application's consistency after an unclean shutdown. A database may need recovery, and a queue may need replay.
- `--live-restore` keeps containers running during a daemon upgrade, but networking and user input are interrupted. It is not a backup and does not cover a host reboot.
- Record the boot time, container start time, health status and any data-integrity check in the incident record.

## Recovery from a damaged volume

1. Stop the container that owns the volume; do not delete the volume.
2. Preserve the damaged volume or a filesystem snapshot for investigation.
3. Restore the last verified archive into a new volume.
4. Validate with the application before switching traffic.
5. Record the data-loss window (backup timestamp to failure) and the owner who accepts it.
6. Only remove the damaged volume after the incident owner agrees.

## Checklist

- [ ] Stateful volumes inventoried by name, owner, application and retention requirement.
- [ ] Backup method matches the data: application-native, stopped copy or verified snapshot.
- [ ] Archive copied off-host, encrypted where required, and checksummed.
- [ ] Restore performed into a staging volume and validated by the application.
- [ ] Ownership and user-namespace mapping verified after restore.
- [ ] Previous image digest and configuration retained for rollback.
- [ ] Prune scope listed and approved; named volumes explicitly reviewed.
- [ ] Data-loss window and unverified steps recorded.

## Sources

- Docker, *Volumes* — lifecycle, named and anonymous volumes, backup and restore with `--volumes-from`, read-only mounts, `docker volume prune`. <https://docs.docker.com/engine/storage/volumes/> — accessed 2026-12-08.
- Docker, *docker system prune* — exact scope of `-a`, `--volumes` and `--filter`. <https://docs.docker.com/reference/cli/docker/system/prune/> — accessed 2026-12-08.
- Docker, *docker container run* — `--mount`, `--volumes-from`, `--rm`, `--read-only`, restart policy. <https://docs.docker.com/reference/cli/docker/container/run/> — accessed 2026-12-08.
- Docker, *Start containers automatically* — restart behaviour after daemon restart and host reboot. <https://docs.docker.com/engine/containers/start-containers-automatically/> — accessed 2026-12-08.
- Docker, *Isolate containers with a user namespace* — volume ownership under remapping. <https://docs.docker.com/engine/security/userns-remap/> — accessed 2026-12-08.
- Open Container Initiative, *Runtime specification — configuration* — mount options and read-only semantics. <https://github.com/opencontainers/runtime-spec/blob/main/config.md> — accessed 2026-12-08.
