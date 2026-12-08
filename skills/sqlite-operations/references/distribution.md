# Distribution

## When to load this reference

Load when shipping a database inside an application, handling first-run creation, designing update behavior, or explaining why `-wal`/`-shm` must not be bundled.

## Two databases in one app

Most apps have two distinct files:

- **Bundled reference data**: read-only, shipped with the app, replaced on update. Examples: a product catalog, a dictionary, geodata.
- **User data**: writable, created on first run, owned by the user, migrated but never replaced.

Conflating them is the most common distribution bug: an app update overwrites the user's data with the bundled seed.

## Shipping the bundled database

- Ship **only the main file**. `-wal` and `-shm` are runtime state; including them causes stale data, permission errors and possible corruption.
- Make it clean: run a checkpoint and close all connections before packaging, or produce it with `VACUUM INTO` from a verified source.
- Record `application_id` and `user_version` so the app can validate it.
- Keep it small; strip indexes the app does not use, or vacuum it.
- Verify the packaged file with `integrity_check` in the build pipeline.

## Opening it

```text
file:/path/to/bundle.db?mode=ro&immutable=1
```

- `mode=ro` opens read-only.
- `immutable=1` tells SQLite the file cannot change, skipping locking. Use it only if truly nothing writes, including no `-wal`/`-shm` creation.
- If the file is on read-only media and is in WAL mode, the open rules are stricter (existing `-shm`/`-wal`, a writable directory, or `immutable`). Prefer converting bundled databases to `journal_mode=DELETE` before packaging.

## First run

1. If the user database does not exist, create it (or copy the seed) in the writable user-data directory, not next to the bundle.
2. Set the schema `user_version` and `application_id`.
3. Enable WAL if appropriate for user data.
4. Never write to the app bundle; some platforms fail or silently discard writes.

## Updates

- Update the bundled reference database by replacing it (it is read-only).
- Update the user database only by running migrations, after a backup.
- Detect version skew: an old app opening a newer user database must refuse or migrate safely, not corrupt it.
- Keep the previous user database until the new version is verified.

## Security and privacy

- The bundle is public; never ship secrets or personal data in it.
- The user database may contain sensitive data: use the platform's protected directory, set file permissions, and consider encryption (SQLCipher/SEE or an encrypted volume).
- Backups and exports inherit the sensitivity; protect them too.

## Testing

- Fresh install, upgrade over an old version, downgrade attempt, and a corrupt bundled file.
- Confirm the update does not touch the user database.
- Confirm `-wal`/`-shm` are absent from the package and from a clean first-run directory after close.
- Restore a user backup and open it with the new app.

## Checklist

- Bundled file read-only and free of `-wal`/`-shm`.
- User file created once in a writable, protected location.
- Updates migrate, never replace, user data.
- Version skew handled.
- Package and pipeline verify integrity.
