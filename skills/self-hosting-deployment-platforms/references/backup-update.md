# Backup, restore and update

## What must be backed up together

A panel backup is a set of mutually dependent pieces. Restoring only one is a common way to lose an installation.

| Piece | Coolify | Dokploy |
|---|---|---|
| Application data | `/data/coolify` | `/etc/dokploy` |
| Secrets | `/data/coolify/source/.env` (`APP_KEY`, DB/Redis passwords, Pusher secrets) | Docker secrets such as `dokploy_postgres_password`; any auth secret |
| Panel database | PostgreSQL volume | `dokploy-postgres` volume |
| Cache/session | Redis (usually rebuildable) | n/a in the documented model |
| Proxy state | Proxy configuration and certificates | `/etc/dokploy/traefik`, `acme.json` |
| Application data | Deployed volumes and databases | Deployed volumes and databases; S3 destinations and volume backups documented |
| Build artifacts | Optional; large and usually rebuildable | Optional |

The secrets file is as sensitive as the data. Encrypt backups and store the encryption key separately.

## A backup procedure

1. **Quiesce or snapshot.** Prefer a filesystem snapshot or a database dump over copying a live database directory. A file-level copy of a running Postgres data directory can be inconsistent.
2. **Dump the database** with the database's own tool, or stop the panel briefly for a cold copy.
3. **Copy configuration, secrets and proxy state.**
4. **Copy application volumes** with their own consistency method (dump, stop, or snapshot).
5. **Encrypt** the archive (age, GPG or the storage backend's encryption).
6. **Store off-host**, ideally off-site, with retention and immutability if available.
7. **Record** the version, date, size and checksum.

Example shape, adapted to the real paths:
```sh
# illustration only; verify paths and use the database's dump tool
tar --one-file-system -C /data/coolify -cf - . | age -r <recipient> > coolify-$(date +%F).tar.age
```
Do not run a backup command you have not adapted and tested.

## Restore verification

An untested backup is a hypothesis.

1. Provision a scratch host with the **same panel release**.
2. Restore data, secrets and database in the documented order.
3. Start the panel and log in with an existing admin.
4. Confirm projects, environments, deployments and integrations are present.
5. Redeploy a trivial application and confirm it runs.
6. Record the restore duration (RTO) and the data-loss window (RPO).

If the panel cannot start after restore, the usual causes are a version mismatch, a missing/incorrect `APP_KEY` or auth secret, or a database restored without its matching credentials.

## Updates

### Policy

- **Pin** for production. Know the exact release and keep its assets.
- **Read the changelog** for breaking changes, migrations and Docker/proxy requirements.
- **Snapshot first.** Update is a change with a rollback plan.
- **Use a maintenance window** with an owner available.
- **One instance at a time.** Do not let an auto-update move a production panel while you are deploying.
- **Re-verify** login, proxy, a deploy and a rollback afterward.

### Coolify

The panel has an update channel: stable, preview or nightly. Preview is beta/RC; nightly is less tested and may include breaking changes. Use them only on instances you can rebuild. The installer can set the channel with `--preview` or `--nightly`.

### Dokploy

Update with:
```sh
curl -sSL https://dokploy.com/install.sh | sh -s update
```
or with the `install.sh` from the target release. The main script always targets the latest release; a pinned release's own script matches that version's setup. Traefik is not updated by the Dokploy update; update it from the dashboard after reading its release notes.

### Docker and the host

The panel does not patch the host kernel, Docker Engine or the proxy. Track those separately, and reboot for kernel updates. A panel update is not a host update.

## Migration between hosts

1. Build the new host with the same OS family and panel release.
2. Restore data and secrets.
3. Keep the old host offline but intact until the new one is verified.
4. Move DNS with a short TTL.
5. Verify from an external client, then decommission the old host and securely destroy its disks or data.

Do not run two panels managing the same Docker host or Swarm.

## Automation caution

Automatic panel updates are risky because the panel is the thing you need in order to fix a failed deploy. Prefer notify-first, snapshot, then update manually. The same logic applies to automatic container updates of the panel itself: a broken panel cannot roll itself back.
