# Lockfiles and workspaces

## Lockfiles

| Manager | File | Format notes |
|---|---|---|
| npm | `package-lock.json` | JSON; `lockfileVersion` 2 (legacy-compatible) and 3 (current). `npm-shrinkwrap.json` takes precedence and can be published. |
| pnpm | `pnpm-lock.yaml` | YAML; starts with a `lockfileVersion`. Importers section for workspaces. |
| Yarn Berry | `yarn.lock` | YAML-like custom format with a cache key per resolution. |
| Yarn Classic | `yarn.lock` | Different, flatter format from Berry. |
| Bun | `bun.lock` | Text lockfile (current). `bun.lockb` is the legacy binary format. |

Rules:

- One authoritative lockfile per project. Delete stale ones from other managers only after confirming CI uses the chosen one.
- Commit the lockfile for applications. Libraries may still commit it for reproducible development, but consumers resolve their own.
- Never hand-edit a lockfile. Change the manifest or an override, then regenerate.
- A lockfile written by another major may be migrated. Treat the migration as a reviewed change.

### Reading a lockfile

```bash
npm ls --all            # resolved tree from package-lock
pnpm list --depth Infinity
yarn why <pkg>
bun pm ls
```

Compare those with the manifest ranges. A resolved version outside the declared range means a stale lockfile or an override.

## Workspaces

| Manager | Declaration | Install command |
|---|---|---|
| npm | `workspaces` in root `package.json` | `npm install` / `npm ci` |
| pnpm | `pnpm-workspace.yaml` | `pnpm install` |
| Yarn Berry | `workspaces` in root `package.json` | `yarn install` |
| Bun | `workspaces` in root `package.json` | `bun install` |

### The `workspace:` protocol

- Supported by pnpm, Yarn and Bun. npm workspaces link by package name and semver range, so verify the installed npm version before assuming `workspace:` works.
- Forms: `workspace:*`, `workspace:^`, `workspace:~`, `workspace:1.2.3`.
- On publish, managers rewrite `workspace:` to a real range (`*` and `^` become the package's actual version, subject to the manager's rules). Test the packed artifact, not the workspace link.

### Linking behavior

- npm and Bun hoist workspace packages into the root tree by default.
- pnpm creates a virtual store and symlinks each workspace package; a dependency must be declared in the package that imports it.
- Yarn Berry with PnP resolves through `.pnp.cjs`; `nodeLinker: node-modules` restores a flat tree.

### Common workspace mistakes

- Importing a sibling without declaring it (works only because of hoisting).
- Two packages with the same name in different folders.
- A `workspace:` range that does not match the sibling's version.
- Running install from a subdirectory instead of the workspace root.
- Committing `node_modules` from one package and masking a missing dependency.

### Focused installs

pnpm has filtering (`pnpm --filter <pkg> ...`) and `pnpm deploy` for producing a deployable directory. npm uses `-w <workspace>`. Yarn has `yarn workspace <name> <command>` and `yarn workspaces foreach`. Bun supports `--filter`. Check the installed version's help before relying on a flag.

## Version pinning

- `packageManager` in `package.json` is read by Corepack, e.g. `"packageManager": "pnpm@12.26.0"`.
- `engines` expresses Node/manager support but is advisory unless `engine-strict` is set.
- `devEngines` can express runtime and package-manager constraints in newer npm.
- Pin the same manager in CI as locally; a global binary can silently differ from the shim.
