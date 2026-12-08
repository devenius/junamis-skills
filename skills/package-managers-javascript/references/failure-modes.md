# Failure modes

Each entry: symptom, likely cause, safe recovery. Start by recording `node -v`, the manager version and the lockfile hash.

## Install and resolution

| Symptom | Likely cause | Recovery |
|---|---|---|
| `ERESOLVE unable to resolve dependency tree` | peer or direct range conflict | upgrade host/plugin together or align ranges; override only with a tracked reason |
| `Cannot find module '<pkg>'` after a fresh install | phantom dependency hidden by hoisting | declare it in the package that imports it |
| Two copies of React / native addon | incompatible ranges in the graph | `npm ls <pkg>` / `pnpm why`, dedupe or scope an override |
| `ERR_PNPM_PEER_DEP_ISSUES` | unmet or conflicting peers | fix the peer relationship; do not silence globally |
| `ERR_PNPM_OUTDATED_LOCKFILE` | manifest changed without lockfile | run install on the branch, review and commit the lock |
| `npm ci can only install with an existing package-lock.json` | missing or mismatched lock | generate/commit the lock; ensure one manager |
| `EINTEGRITY` / checksum failure | corrupted cache or changed tarball | clear cache, verify registry; do not disable integrity |

## Manager and version

| Symptom | Likely cause | Recovery |
|---|---|---|
| `packageManager` version ignored | Corepack shim missing or a global binary wins | `corepack enable`, `corepack install`, check `which pnpm/yarn` |
| `corepack: command not found` | Node 25+ no longer bundles it | `npm install -g corepack` or use the manager installer |
| Lock rewritten by a different version | global vs pinned mismatch | pin the manager in `packageManager` and CI |
| Yarn Berry flag rejected | using Classic syntax on Berry (or vice versa) | `--immutable` on Berry, `--frozen-lockfile` on Classic |

## Workspaces

| Symptom | Likely cause | Recovery |
|---|---|---|
| Workspace package not linked | name/version mismatch or wrong root | fix the declaration; run from the root |
| `workspace:` range errors | npm version without support, or version mismatch | verify support; align the range with the sibling version |
| Sibling imports work only in the monorepo | hoisting masked a missing declaration | declare the dependency; test the packed artifact |
| `pnpm --filter` matches nothing | package name or selector wrong | `pnpm list -r`, correct the selector |

## Scripts and security

| Symptom | Likely cause | Recovery |
|---|---|---|
| Postinstall binary missing | script blocked by policy | approve that package or install the binary on the target platform |
| Install downloads from an unexpected URL | suspicious lifecycle script | stop, inspect, report; do not approve blindly |
| Auth error in CI | expired token, wrong registry, missing scope | fix the secret reference; rotate if exposed |
| Private package installed from public registry | scope mapping missing | configure `@scope:registry`; treat as possible compromise |

## Reporting blocked work

State the manager and Node versions, the exact command, the full error, the lockfile that was used, what you changed and reverted, and what remains unknown. Never claim a frozen install or audit passed without running it.
