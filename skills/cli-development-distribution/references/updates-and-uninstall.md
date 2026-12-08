# Updates and uninstall

## When to load this reference

Load when defining version compatibility, migrating config, adding an update check or auto-update, staging a rollout, planning rollback, or changing what uninstall removes.

## Version contract

| Change | Version bump | User-visible meaning |
|---|---|---|
| Bug fix, no API or output change | Patch | Safe to adopt automatically within a channel |
| New flag, additive output field, new subcommand | Minor | Existing scripts continue to work |
| Removed or renamed flag, changed default, changed output shape | Major | Read the migration note; pin until ready |
| Config schema change that requires migration | Major or minor per policy | Back up before first run; downgrade may not read the new schema |
| Pre-release | Pre-release identifier | Lower precedence than the matching release; opt-in channel only |

SemVer 2.0.0 defines precedence, not a promise that every project follows it. State the project's policy and the parts of the CLI that count as public API.

## Config migration

1. Read the old file without modifying it.
2. Detect the schema version and decide whether migration is needed.
3. Validate the old content; on failure, stop with a path and a recovery instruction.
4. Write a timestamped backup next to the file, with restrictive permissions.
5. Write the new content to a temporary file in the same directory.
6. Flush and rename atomically.
7. Record the migration in a log or metadata file.
8. Re-read and validate the result before proceeding.

If any step fails, leave the original untouched. Provide a `config recover` or documented manual restore. Make migration idempotent and test a kill between every step.

Downgrade options:

- restore the backup automatically when the older version refuses the new schema;
- refuse to start with a clear message and a link to the migration note;
- provide an explicit `--accept-downgrade-loss` path for users who understand the loss.

Never silently drop unknown fields. Preserve them or report them.

## Update design

| Decision | Safe default |
|---|---|
| Consent | Opt-in, or disclosed with a persistent disable |
| Check timing | After the command, never before `--version` or `--help` |
| Frequency | Cached for a bounded interval |
| Transport | TLS plus signature or checksum verification |
| Apply | Download to temp, verify, atomic rename, preserve previous |
| Startup failure | Roll back to the previous artifact and report |
| Pinning | Pinned version suppresses replacement |
| Channels | Stable default; prerelease explicit |
| Rollout | Staged by percentage or cohort with a kill switch |
| Offline | Detect and skip; archive install documented |
| Telemetry | Update outcome may be counted only under the telemetry policy |

An update that cannot be verified must not run. An update that cannot be rolled back must not be automatic.

## Uninstall contract

| Path | Default | `--purge` |
|---|---|---|
| Binary / package files | Remove | Remove |
| Shell completions | Remove | Remove |
| Man pages | Remove | Remove |
| Cache | Preserve | Remove after listing |
| Config and profiles | Preserve | Remove after explicit confirmation |
| Credentials / tokens | Preserve; instruct manual revocation | Remove only with a separate, explicit action |
| User-created data | Never remove | Never remove unless the user names it |

`--purge` prints the exact paths and asks for confirmation. A dry run lists them without deleting. Document residual data and how to remove it manually.

## Rollout and rollback checklist

- Previous artifact retained and reachable.
- Update manifest can point back to the previous version.
- Rollback does not require the new version to start.
- Config written by the new version has a documented downgrade path.
- Kill switch tested.
- Support has the version, channel, and hash needed to diagnose.
- Advisory text prepared for a bad release.

## Sources

- Semantic Versioning 2.0.0 — precedence, pre-release and deprecation; accessed 2026-12-08: https://semver.org/
- Command Line Interface Guidelines, robustness and state changes; accessed 2026-12-08: https://clig.dev/
- Sigstore, *Signing Blobs* — verification before execution; accessed 2026-12-08: https://docs.sigstore.dev/cosign/signing/signing_with_blobs/
- Homebrew, *Formula Cookbook* — upgrade and caveat behavior for formula-managed installs; accessed 2026-12-08: https://docs.brew.sh/Formula-Cookbook
