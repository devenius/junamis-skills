# Data and backup

Load when classifying what a self-hosted service stores, setting RPO/RTO, or designing and proving a restore.

## Classify the data first

| Class | Examples | Backup | Retention |
|---|---|---|---|
| Config | Compose file, proxy config, unit files | Yes, versioned | Keep history |
| Secrets | Passwords, keys, tokens, encryption keys | Yes, in a secret store; never in the same place as the database | Until rotated |
| Database | App state, users, settings, audit | Yes, consistent snapshot plus dump | Per policy |
| User data | Uploads, documents, media | Yes, with integrity check | Per policy |
| Derived | Cache, thumbnails, indexes, logs | Usually no; rebuild | Bounded |

If you cannot say which class a path belongs to, inspect the volume before copying it. Copying a live database file is not a backup.

## Define RPO and RTO from criticality

- **RPO** is how much data you can lose. It sets backup frequency and whether you need point-in-time recovery.
- **RTO** is how long restore may take. It sets whether you need a warm spare, pre-staged images, or a documented manual rebuild.
- Record both. "We have backups" without numbers cannot be reviewed.

## Backup design

1. Choose a consistency method: quiesce the app, use the database's dump/snapshot, or snapshot the filesystem. Never copy an open database blindly.
2. Keep at least three copies, on two media, with one off-site or off-host. Encrypt the off-site copy and protect the key separately.
3. Back up the secrets needed to decrypt and start: encryption key, session secret, JWT secret, TLS keys. A database without its encryption key is unrecoverable.
4. Prefer immutable or append-only targets for the copy that ransomware or a mistake could reach.
5. Bound and monitor the job: size, duration, exit status and free space.
6. Record the repository, the credential source and who can restore.

## Restore drill

A backup is a hypothesis until restored.

1. Create a scratch host or directory that shares nothing with production.
2. Restore the latest backup plus the matching secrets and the same image version.
3. Start the app and validate at the application level: log in, read a known record, open a file, run a query.
4. Compare counts or checksums for a sample of user data.
5. Record the date, duration, version, result and any manual steps.
6. Delete or isolate the scratch copy when done, and schedule the next drill.

Do the drill before you need it, and repeat on a schedule that matches RPO/RTO.

## Common mistakes

- Backing up a volume while the database writes to it, producing a torn copy.
- Keeping the backup and the encryption key on the same host or in the same repository.
- Backing up only containers, not named volumes or bind mounts.
- Assuming a `docker volume` is portable: ownership and labels may not survive a move.
- Never deleting old backups until the disk is full and the next job fails silently.
- Restoring into production first instead of a scratch target.

## Verification

- Every irreplaceable path is listed with its class and backup destination.
- RPO/RTO are written and match the schedule.
- A restore into a scratch target succeeded and was validated at the application level, with the date recorded.
- Secrets required to decrypt and start are stored separately from the data and are themselves backed up.
- The job is monitored for failure and free space.
