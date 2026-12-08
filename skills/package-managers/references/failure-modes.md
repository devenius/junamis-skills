# Failure modes

Diagnose from the recorded state: manager version, lockfile, registry and command. Each entry gives the symptom, the likely cause and a safe recovery.

## Resolution

| Symptom | Likely cause | Recovery |
|---|---|---|
| `ERESOLVE unable to resolve dependency tree` | peer or direct range conflict | upgrade host and plugin together, or align the direct range; use an override only with a reason |
| Resolver backtracks for minutes (pip, Poetry) | broad ranges with many candidates | pin the direct dependencies; use a faster resolver; inspect the conflict |
| `No matching distribution found` | Python/platform marker, yanked release or wrong index | check the marker and index; choose a supported version |
| Maven resolves an older transitive | nearest-definition wins | add `dependencyManagement`; inspect `dependency:tree -Dverbose` |
| Gradle picks an unexpected version | highest-version conflict strategy | add a constraint or platform; use `dependencyInsight` |
| Go upgrades a transitive | minimal version selection | pin with `go get module@version`; understand MVS before editing |

## Lockfiles

| Symptom | Likely cause | Recovery |
|---|---|---|
| Lockfile rewrites on every install | different manager version or changing registry metadata | pin the manager; use one registry; install frozen |
| Lockfile conflict in a merge | two branches resolved independently | take one side, reinstall, commit the regenerated lock |
| Lock format not recognized | lock written by another major | migrate with the manager's documented path, or re-lock |
| Huge unexpected lock diff | a wide range or a `latest` tag | revert, update one package at a time |
| `go.sum` mismatch | proxy or cache served different bytes | clear module cache; verify `GOSUMDB`; investigate before bypassing |

## Installed tree

| Symptom | Likely cause | Recovery |
|---|---|---|
| Works locally, fails in CI | warm cache or existing tree masked a missing declaration | clean install with frozen lock and empty cache |
| Phantom dependency | hoisting exposed an undeclared package | declare it in the consuming package |
| Duplicate singleton / `instanceof` fails | two copies of a stateful package | dedupe or override to one version; verify at runtime |
| Platform binary missing | optional package for another OS/arch | install on the target platform; declare optional |
| Stale workspace link | name/version mismatch | fix the workspace declaration and reinstall |

## Integrity and security

| Symptom | Likely cause | Recovery |
|---|---|---|
| Integrity/checksum error | corrupted cache, proxy or changed tarball | clear cache, verify registry; do not disable verification |
| Install script downloads a binary from a URL | unapproved build hook | approve the exact package or use a vendored binary; review the script |
| Auth failure in CI | expired token, wrong scope or registry URL | fix the secret reference; rotate if exposed |
| Private package resolves from public registry | scope mapping missing | configure the scoped registry; treat as a possible compromise |

## Reporting blocked work

When a failure cannot be resolved safely, report:

1. The exact command and manager version.
2. The full error, not a paraphrase.
3. The lockfile state (committed? which manager wrote it?).
4. What you changed and reverted.
5. What remains unknown and the smallest safe next step.

Never report a warm-cache install as reproducible, a suppressed error as fixed, or an audit you did not run as clean.
