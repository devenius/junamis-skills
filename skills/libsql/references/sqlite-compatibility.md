# SQLite compatibility

libSQL keeps SQLite's file format and API and is described by its maintainers as fully backwards compatible. That means most SQLite knowledge transfers, but not all of it is safe to assume.

## What carries over

- SQL dialect, types and affinity, indexes, triggers, views, `PRAGMA` surface.
- The single-writer model and WAL behavior on a local file.
- Foreign keys are per connection and off by default.
- The `-wal` and `-shm` files are part of the state.
- The backup API and `VACUUM INTO` for consistent copies.
- `user_version` / `application_id` for schema versioning.

## What changes

- The library reports the fork's version string; a newer upstream SQLite feature may not be present.
- Server and replica modes change where the file lives and who owns writes.
- Remote connections add latency per statement; batch and use transactions.
- Auth and TLS apply to remote URLs.
- Vector types and functions are libSQL extensions that plain SQLite lacks.
- Some SQLite extensions are bundled or available differently; check the extension list for your build.

## Porting checklist

1. Record `sqlite_version()` and the libSQL release.
2. Run the existing test suite against the libSQL build, not only against SQLite.
3. Check compile options and extensions used (`PRAGMA compile_options`).
4. Verify pragmas per connection, especially `foreign_keys`, `busy_timeout` and `synchronous`.
5. Decide the deployment mode; a file that was local may become remote.
6. Re-test backup and restore in the new mode.
7. Measure latency if any query now crosses the network.

## Do not

- Copy a database file while the process is writing.
- Assume a remote server is a drop-in for a local file under the same locking expectations.
- Assume a libSQL feature is in the SQLite your platform bundles, or the reverse.
- Treat "backwards compatible" as "identical error messages and query planner behavior".
