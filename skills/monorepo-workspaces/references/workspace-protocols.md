# Workspace protocols, catalogs and resolution

## When to load this reference

Load this when choosing how internal packages are declared, migrating a repository between managers or protocols, adding a catalog or override, changing the linker or hoisting model, or diagnosing a package that resolves from the registry instead of the checkout.

## Declaration model by manager

| Manager | Workspace declaration | Local linking default | Publish conversion |
|---|---|---|---|
| pnpm | `pnpm-workspace.yaml` `packages` globs | `workspace:` always local; plain ranges only when `linkWorkspacePackages` is enabled and the version matches | `workspace:` and `catalog:` replaced on pack/publish |
| npm | root `package.json` `workspaces` array | Workspace packages symlinked on install; internal dependency saved as a normal range | No `workspace:` protocol conversion; the range is what ships |
| Yarn Classic | root `package.json` `workspaces`, root `private: true` | Hoisted to root `node_modules`; mismatched versions fall back to the registry | Normal ranges; no pnpm-style protocol |
| Yarn modern | Workspace configuration in `.yarnrc.yml` and manifests | Depends on the configured linker and installed release | Verify `workspace:` support in the installed Yarn release notes |

Do not carry pnpm semantics into npm or Yarn Classic. A manifest that relies on `workspace:*` will not install under a manager that does not implement it.

## Protocol selection

### pnpm forms

| Spec | Development result | Packed result | Use |
|---|---|---|---|
| `workspace:*` | Local package at any version | Exact local version, e.g. `1.5.0` | Apps and tightly coupled packages |
| `workspace:^` | Local package | `^1.5.0` | Published library with compatible consumers |
| `workspace:~` | Local package | `~1.5.0` | Published library with narrow patch tolerance |
| `workspace:1.5.0` | Local only if that version exists | `1.5.0` | Pinned internal contract |
| `workspace:^1.5.0` | Local if the version satisfies the range | `^1.5.0` | Explicit range while still local |
| `workspace:foo@*` (alias) | Local package under another name | `npm:foo@1.5.0` | Renamed dependency |
| `workspace:../foo` | Local by path | Regular version spec | Monorepo layouts where the name is not stable |
| `catalog:` | Catalog entry | Regular range | Shared third-party versions |

A missing local version under a `workspace:` spec is a hard error. That is the point: it prevents a silent registry fallback. Do not replace it with a plain range to unblock install.

### npm and Yarn ranges

npm saves an internal dependency as a normal semver range and symlinks it when the workspace version satisfies that range. Yarn Classic does the same and hoists to the root. Consequences:

- The manifest does not record that the edge is internal. A published package can install a different version from the registry.
- A version mismatch silently installs the registry copy, which is correct for some build tools but surprising for application code.
- There is no pack-time protocol conversion to inspect. The published range is the contract.

When the manager has no local protocol, record which edges are intended to be local and add a check that the installed path is the workspace path.

## Catalogs

A catalog is a named map of dependency ranges in the workspace root. Packages reference `catalog:` or `catalog:<name>` instead of repeating the range.

| Decision | Guidance |
|---|---|
| Default catalog | One version per dependency for the common case |
| Named catalog | A migration lane, a legacy major or a genuinely different runtime |
| Catalog for internal packages | Supported by current pnpm; expands to the configured range, then links |
| Catalog for local paths or tarballs | Supported in current pnpm; resolve relative to the workspace file |
| Cleanup | Remove unused entries deliberately; do not let the catalog become a dependency archive |

Rules:

1. Put third-party versions in catalogs; keep internal edges explicit so the graph is readable.
2. One dependency should have one version unless a named lane documents why not.
3. Changing a catalog entry changes every referencing package; review it as a workspace-wide dependency change.
4. `catalog:` is removed on publish. Verify the packed manifest, especially for peer dependencies.
5. Catalog syntax and supported protocols differ by pnpm major. Confirm the installed version.

## Overrides and peer dependencies

An override forces a transitive resolution. Use it for a known defect, a security floor or an incompatible duplicate, not to silence a peer warning.

| Situation | Preferred action | Avoid |
|---|---|---|
| Two incompatible majors of a runtime library | Align the direct ranges; use a narrow override only if a transitive dependency blocks it | A global override that hides the real conflict |
| Peer range too narrow for the host | Fix the package's peer range and publish a compatible version | `peerDependencyRules.allowAny` as a permanent setting |
| Missing optional peer | Declare it optional only if absence is supported | Installing it as a hard dependency for every consumer |
| Duplicate stateful package | One implementation plus wrappers, or isolate the state | Assuming dedupe preserves identity |

After an override, inspect the resolved tree with `pnpm why`, `npm ls` or the Yarn equivalent. An override that changes resolution without a test is an unverified change.

## Hoisting and phantom dependencies

Hoisting moves dependencies to a shared `node_modules` level. It makes undeclared imports work in the workspace and fail after publish.

| Model | Behavior | Risk |
|---|---|---|
| pnpm strict linker | Each package sees only declared dependencies; workspace links are explicit | A missing declaration fails early, which is desirable |
| pnpm hoisted or shamefully hoisted | Broader access for compatibility | Phantom dependencies become invisible again |
| npm default | Hoists where possible, nests on conflict | Undeclared imports can work locally |
| Yarn Classic | Hoists to root; `nohoist` for exceptions | Layout differs from a published install |

Detection:

- Pack the package, install the tarball in a clean fixture and import every public entry.
- Search for imports not present in the package manifest.
- Compare the workspace run with a strict install or an isolated consumer.
- Treat a workspace-only pass as a warning, never as proof.

## Lockfile ownership

One workspace normally has one lockfile at the root. It records the resolved graph for every package.

- Pin the manager version and use one install command for developers and CI.
- Use the frozen-lockfile mode in CI so a manifest change without a lockfile change fails.
- Resolve conflicts by regenerating from the merged manifests, not by hand-editing entries.
- A lockfile diff is a dependency change; review it with the manifest diff.
- Per-project lockfiles are a deliberate topology choice. If used, state which command updates which lock and how CI installs.
- Sparse checkouts and filtered installs have manager-specific behavior. Confirm the installed version before relying on selective updates.

## Migration sequence

1. Record the current manager, version, workspace globs and resolved internal edges.
2. Add or normalize the workspace declaration and confirm every package is included exactly once.
3. Convert internal edges to the chosen protocol, one package group at a time.
4. Regenerate the lockfile and compare the resolved tree.
5. Move repeated third-party ranges into a catalog, then remove duplicates.
6. Add overrides only for remaining known conflicts, each with a reason.
7. Pack every publishable package and inspect the converted manifest.
8. Run a clean install and the affected test suite.
9. Remove the old configuration only after the new path is verified.

Rollback is the previous manifests plus the previous lockfile. Keep both until the new path is accepted.

## Sources

- pnpm, *Workspaces* (accessed 2026-12-08): https://pnpm.io/workspaces — declaration, `workspace:` forms, aliases, relative paths, publish conversion, linking settings, shared lockfile and cycles. Anchor pnpm 12.26.0 (2026-12-02); current docs also describe behavior added in 12.x minors.
- pnpm, *Catalogs* (accessed 2026-12-08): https://pnpm.io/catalogs — default and named catalogs, workspace and local entries, publish replacement, `catalog.mode` and error codes.
- pnpm, *Settings* (accessed 2026-12-08): https://pnpm.io/settings — workspace globs, overrides, hoisting, peer rules, lockfile and versioning settings.
- npm CLI v11.21.3, *Workspaces* (last edited 2026-02-11, accessed 2026-12-08): https://docs.npmjs.com/cli/v11/using-npm/workspaces — declaration, symlinking, `-w`, `--workspaces`, `--if-present` and run order.
- Yarn Classic, *Workspaces* (accessed 2026-12-08): https://classic.yarnpkg.com/lang/en/docs/workspaces/ — root `private: true`, globs, hoisting, registry fallback on version mismatch, publishing caveats and no nested workspaces.
- Node.js, *Modules: Packages* (accessed 2026-12-08): https://nodejs.org/api/packages.html — resolution and package boundaries behind these tools.

Protocol conversion, catalog support and hoisting defaults are version-dependent. Verify the installed manager before quoting a form or setting.
