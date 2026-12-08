# Workspace failure modes and recovery

## When to load this reference

Load this when an install resolves the wrong package, a published tarball disagrees with the workspace, versions or lockfiles drift, a release publishes out of order, or a workspace-wide dependency change breaks unrelated packages.

## Diagnosis sequence

Work in this order. Each step narrows the cause without mutating the repository.

1. **Manager and version.** Read `packageManager`, the lockfile format and the CI install command. Two majors can produce different trees from the same manifests.
2. **Exact specifier.** Read the failing manifest line. Distinguish `workspace:`, `catalog:`, a plain range, an alias, a relative path and a `file:` or `link:` spec.
3. **Resolution.** Ask the manager why the package resolved where it did (`pnpm why`, `npm ls`, Yarn's equivalent). Record the resolved path and version.
4. **Lockfile.** Check whether the entry matches the manifest. If not, the lockfile is stale or was hand-edited.
5. **Packed manifest.** Pack the package and inspect the converted ranges. The workspace view is not the consumer view.
6. **Registry state.** For publish failures, confirm which versions and tags exist before retrying anything.

Do not start by deleting the lockfile, widening a range or adding a global override. Those actions remove evidence and often hide the real defect.

## Resolution failures

| Symptom | Likely cause | Safe recovery | Prevention |
|---|---|---|---|
| Internal package installs from the registry | Plain range, missing `workspace:`, or version mismatch under a range-based link | Change the edge to an explicit local protocol, reinstall, verify the resolved path | Protocol policy plus a check that internal paths are workspace paths |
| `workspace:` spec fails to install | Referenced version is absent or the package is not in the workspace globs | Fix the version or the globs; do not downgrade to a plain range | Keep package versions and workspace globs reviewed together |
| Alias resolves to the wrong name | Alias syntax or pack conversion misunderstood | Inspect the packed manifest; correct the alias form | Test aliases in the consumer fixture |
| Relative `workspace:` path breaks after pack | Relative specs are layout-dependent | Use the package name unless the layout is fixed | Avoid relative specs for published packages |
| Catalog entry missing | `catalog:` used for a dependency with no entry | Add the entry or use an explicit range | Catalog coverage check in CI |
| Recursive catalog definition | A catalog entry references `catalog:` | Replace the entry with a concrete range | Validate catalog definitions before install |
| Registry copy wins after a version bump | Dependent range no longer matches the local version | Bump or widen the dependent range deliberately; verify local link | Release-time dependent bump propagation |

## Phantom dependencies

A phantom dependency is imported but not declared. It resolves because another package installed it at a hoisted location.

Detection:

- Pack the package and install the tarball in a clean directory outside the workspace.
- Import every public entry and run the package's own tests from the packed artifact.
- Compare with a strict linker or an isolated install.
- Search source imports against the manifest dependency lists.

Recovery:

1. Add the missing package to `dependencies`, `devDependencies` or `peerDependencies` according to where it is needed at runtime.
2. If it is host-provided, declare a peer range and make it optional only if absence is supported.
3. Reinstall from the lockfile, then repeat the packed-consumer test.
4. Add a check that fails when an import has no declaration, or adopt stricter linking for the packages where it is practical.

Never "fix" a phantom dependency by hoisting more broadly.

## Hoisting and identity

| Symptom | Cause | Recovery |
|---|---|---|
| Two copies of a stateful library | Conflicting versions, dual package format or an override | Align the range, use one implementation with wrappers, or isolate state deliberately |
| `instanceof` fails across packages | Separate module instances | Share one instance through the host or a peer dependency; test identity |
| Works locally, fails in CI | Different linker or hoisting setting | Run the same install command and manager version in both places |
| Works in workspace, fails for consumer | Symlink or hoisting masked a missing file or dependency | Pack and test outside the workspace |

## Lockfile conflicts

| Situation | Action |
|---|---|
| Conflict in one entry | Regenerate from the merged manifests; do not choose a side by hand |
| Both branches added dependencies | Merge manifests, then run the pinned manager's install |
| Lockfile changed without a manifest change | Investigate; it may be a transitive update or a different manager version |
| CI fails frozen install | The manifest and lockfile disagree; regenerate locally with the pinned version |
| Repeated conflicts in one file | Reduce concurrent dependency changes or assign lockfile ownership |

A lockfile is generated output. Treat a hand-edited lockfile as unverified.

## Catalog and override drift

- A catalog entry changed but one package still declares a direct range: decide whether the direct range is an exception and record it.
- Two named catalogs carry the same dependency: either merge them or document the migration lane.
- An override outlived its reason: remove it, regenerate, and run the affected tests.
- A peer warning was silenced with `allowAny`: replace it with a correct peer range before the next major release.
- Catalog cleanup removed an entry still in use: restore the entry and add a usage check.

## Version and release failures

| Symptom | Cause | Recovery |
|---|---|---|
| Dependent did not bump after a contract change | Independent policy with no propagation rule | Publish a dependent patch/minor with the new range; add a propagation check |
| Version jumped unexpectedly | Wrong bump type in a changeset or commit | Correct the changeset before versioning; after publish, deprecate and release forward |
| Two tools edited versions | Changesets and release-please both active | Stop one, reconcile manifests, and define one source of truth |
| Tag exists without a package | Tagging and publishing are separate steps | Publish the missing version or delete the tag only with owner approval |
| Package exists without a tag | Publish ran without tag creation | Create the tag at the published commit; verify the registry |
| Publish failed midway | Auth, registry or manifest error after some packages published | Record the live set, verify consistency, resume missing packages only |
| Package published before its dependency | Publish order not topological | Publish the dependency, verify, then the dependent; add an order check |
| Version label reused | Registry allows overwrite or a tag moved | Freeze the tag, identify the actual digest or tarball, publish a new patch |

## Unsafe recovery actions

Avoid these unless the owner explicitly approves and the consequence is understood:

- Deleting the root lockfile to "reset" resolution.
- Widening an internal range to a `*` or a registry range to bypass a local protocol error.
- Adding a global override for a peer conflict.
- Unpublishing a version that consumers may already have locked.
- Moving or deleting a release tag.
- Publishing from a dirty tree or an unpinned manager.
- Re-running a partial publish with new versions instead of the missing ones.

## Reporting a blocked workspace

State:

- manager and version, lockfile hash and install command;
- the exact specifier and the resolved path or registry version;
- the packed manifest result, if packing was possible;
- which registry versions and tags exist;
- what was not checked and what access or decision would unblock it.

Never present a workspace-only install as a consumer test or a dry run as a publication.

## Sources

- pnpm, *Workspaces* (accessed 2026-12-08): https://pnpm.io/workspaces — cycle warnings, linking behavior, publish conversion and shared lockfile.
- pnpm, *Catalogs* (accessed 2026-12-08): https://pnpm.io/catalogs — catalog errors and publish replacement.
- npm CLI v11.21.3, *Workspaces* (accessed 2026-12-08): https://docs.npmjs.com/cli/v11/using-npm/workspaces — symlink and range behavior.
- Yarn Classic, *Workspaces* (accessed 2026-12-08): https://classic.yarnpkg.com/lang/en/docs/workspaces/ — hoisting and registry fallback caveats.
- Changesets, *Versioning and Publishing* and *Automating Changesets* (accessed 2026-12-08): https://changesets.dev/guide/versioning-and-publishing, https://changesets.dev/guide/automating — tags, partial automation and token cautions.
- Node.js, *Modules: Packages* (accessed 2026-12-08): https://nodejs.org/api/packages.html — resolution rules behind phantom-dependency symptoms.

Symptoms and recovery steps depend on the installed manager and release tool. Confirm versions before applying a version-specific fix.
