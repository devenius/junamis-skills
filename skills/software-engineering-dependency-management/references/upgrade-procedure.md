# Single-package upgrade procedure

Use this for one package, one target version, and one reason. If the request covers several packages, split it first; each upgrade gets its own evidence and its own revert.

## 1. Record the request

```yaml
package: <name>
from: <resolved version>
to: <target version or range>
reason: feature | advisory | support-baseline | maintenance
advisory: <id, if any>
requested_by: <issue, user, or policy>
```

If the target is "latest", resolve what latest means today and record the version. Do not let a floating tag decide a major upgrade.

## 2. Establish the baseline

Run and record the project's own commands:

- test (full suite, not only the package's tests),
- build or package,
- type-check and lint if the project runs them,
- audit, if the task is advisory-driven,
- bundle or artifact size, if tracked.

A red baseline is a finding. Fixing it is a separate task unless the user says otherwise. Proceeding on red makes the upgrade unverifiable.

## 3. Read the upstream record

For every release between current and target:

- Read the changelog or GitHub releases.
- List breaking changes, deprecations, removed APIs, and changed defaults.
- Note required runtime, peer, or configuration changes.
- Save the URLs and the version range covered.

If the package has no changelog, read the diff of the relevant source between tags or the migration guide. "No changelog" is not "no breaking changes".

## 4. Check the resolution constraints

- `peerDependencies` of the target version against installed versions.
- Engine or runtime constraints against the project's runtime.
- Workspace protocol and internal package ranges.
- Whether the target is a direct dependency or arrives transitively.

Resolve conflicts before installing. A peer warning that the project ignores is a future runtime failure.

## 5. Edit only the manifest

Change the single constraint. Do not reformat the file, reorder dependencies, or update neighbors in the same edit. If the manifest uses exact pins, keep the style; if it uses ranges, respect the project's policy.

For a new package, record why an existing dependency does not cover the need before adding it.

## 6. Install through the project's manager

- Use the manager and version the project declares.
- Let the lockfile update through normal resolution.
- Do not delete the lockfile, disable frozen mode, or switch managers.
- If install scripts are enabled, review what the new package runs at install time.

## 7. Review the lockfile diff

Classify every changed entry:

| Entry | Expected? | Action |
|---|---|---|
| Target package version | Yes | Confirm it matches the target |
| Target's declared dependencies | Usually | Confirm they match its manifest |
| Shared transitive dependency | Sometimes | Explain why the resolution moved |
| Unrelated package | No | Revert and investigate |
| Integrity or resolved URL change for an unrelated package | No | Revert; check registry configuration |
| Removed package | Only if no longer required | Confirm nothing imports it |

If the manager reports that the lockfile is already up to date, force a re-resolution only through a documented manager command, and review the resulting diff with the same table.

## 8. Fix only required call sites

Search the repository for imports and symbols named in the breaking changes. Update those call sites, and only those. A codemod is acceptable when it is scoped, reviewed, and its diff is inspected rather than trusted.

Unrelated cleanup, renames, and modernization belong in a separate change.

## 9. Verify against the baseline

- Test, build, type-check, lint: same or better than baseline.
- Advisory: audit output shows the advisory resolved, or the exception is documented.
- Runtime smoke check where the package affects startup, routing, or serialization.
- Bundle or artifact size compared with the baseline when tracked.

Record any new warning. A new deprecation warning is a finding even when tests pass.

## 10. Report

```yaml
package: <name>
change: <from> -> <to>
reason: <reason>
breaking_changes: <list or none>
lockfile: <file>, <n> entries changed, unexpected: none | <list>
commands:
  - <command> -> passed | failed | not run
advisories_closed: <ids or none>
remaining_risks: <list or none>
rollback:
  files: [<manifest>, <lockfile>]
  command: <reinstall command>
```

## Reverting an upgrade

1. Restore the manifest and lockfile from the last known-good commit, not by hand-editing versions.
2. Reinstall through the project's manager so the local tree matches the lockfile.
3. Re-run the baseline checks.
4. If the upgrade was already released, treat the revert as a release with its own rollout and rollback.

Never leave a half-applied upgrade: a manifest on the new version with an old lockfile is a broken state.

## Ecosystem notes

These are behavior-dependent; confirm against the detected manager version.

- **npm**: `npm ci` installs strictly from the lockfile and removes the local tree first. Use it to test reproducibility, not to resolve an upgrade.
- **pnpm**: `--frozen-lockfile` in CI; overrides live in the workspace configuration and affect the whole workspace.
- **Yarn**: modern versions use `--immutable`; classic uses `--frozen-lockfile`. The two lockfile formats are not interchangeable.
- **Python**: pip constraints files and lock tools differ; a `requirements.txt` without hashes is not a lockfile in the reproducibility sense.
- **Go modules**: `go.sum` is the integrity record; a missing sum entry is a supply-chain signal, not a harmless diff.
- **Cargo**: `Cargo.lock` is authoritative for binaries; libraries often do not commit it.
- **Composer, Bundler, Gradle, Maven**: confirm whether the lock or resolved-dependency report is the reviewable artifact before claiming the change is scoped.
