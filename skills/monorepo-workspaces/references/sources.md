# Workspace sources and version gates

## When to load this reference

Load this when a claim depends on a specific package-manager, release-tool or protocol version, when the repository's sources need a dated record, or when you must decide whether a behavior is documented or inferred.

## Version anchors used at authoring

Checked 2026-12-08. These are orientation, not installed facts.

| Tool | Anchor | Note |
|---|---|---|
| pnpm | 12.26.0 (2026-12-02) | Workspace and catalog behavior, settings and publish conversion are major- and minor-dependent |
| npm | CLI 11.21.3 | Workspaces documented for the v11 CLI line |
| Yarn | Classic 1.x documentation | Modern Yarn has a different configuration and protocol story |
| Changesets | CLI 3.1.0 | CLI and `@changesets/*` packages version independently |
| release-please | 17.12.0 (2026-12-03) | Action and CLI versions move independently |
| Node.js | v26.14.0 LTS at authoring time | Only relevant to resolution and engine floors |

The repository itself had no pnpm, Turbo, Nx, Yarn or Bazel binary installed in the authoring environment. Every version claim must be re-established from the project under review.

## What each source supports

| Claim area | Primary source | Confidence |
|---|---|---|
| pnpm workspace declaration and `workspace:` conversion | pnpm *Workspaces* | Documented, version-gated |
| pnpm catalogs and `catalog:` replacement | pnpm *Catalogs* | Documented, version-gated |
| pnpm overrides, hoisting, peers, lockfile | pnpm *Settings* | Documented, version-gated |
| npm workspaces and run order | npm CLI *Workspaces* | Documented for the v11 line |
| Yarn Classic hoisting and caveats | Yarn Classic *Workspaces* | Documented for Classic only |
| Changeset format and release flow | Changesets *Getting Started*, *Versioning and Publishing* | Documented for v3.1.0 |
| Changesets automation and trusted publishing | Changesets *Automating Changesets* | Documented; action versions move independently |
| release-please lifecycle and manifest support | release-please README and manifest docs | Documented for the repository at access time |
| Semver vocabulary | semver.org | Stable specification |

## Version gates to confirm before advising

1. **Manager major.** Does it read `pnpm-workspace.yaml`, root `workspaces`, or both? Does it implement `workspace:` and `catalog:`?
2. **Protocol support.** Are aliases, relative paths, catalog entries for workspace packages and local tarballs supported in this minor?
3. **Publish conversion.** What exactly does the manager write into the packed manifest for each protocol form?
4. **Linker and hoisting defaults.** Is the default strict, hoisted or configurable? Does the change alter phantom-dependency behavior?
5. **Lockfile format.** Can the installed version read the existing lockfile without migration? Does CI use a frozen mode?
6. **Catalog mode.** Is `catalog:` manual, preferred or strict? Does a missing entry fail or fall back?
7. **Release tool.** Which CLI version is installed, which config file does it read, and does it create tags by default?
8. **Registry.** Does it support trusted publishing, staged publishing or immutable versions? Does it allow republishing?

If a gate cannot be answered from the repository, mark the advice conditional and name the command that would answer it.

## Citation rules

- Cite the page and the retrieval date. Do not cite a version you did not confirm.
- Distinguish "the documentation says" from "the installed tool does". The second requires a command and output.
- Do not infer a flag, config key, protocol form, default or error code from another manager.
- Do not quote a benchmark, install-time improvement or registry limit without a source.
- Record preview, beta and release-candidate behavior explicitly; do not present it as stable.
- When a page mixes versions, prefer the section for the installed major and note the difference.

## Sources

- pnpm, *Workspaces* — accessed 2026-12-08: https://pnpm.io/workspaces
- pnpm, *Catalogs* — accessed 2026-12-08: https://pnpm.io/catalogs
- pnpm, *Settings* — accessed 2026-12-08: https://pnpm.io/settings
- pnpm, *pnpm publish* — accessed 2026-12-08: https://pnpm.io/cli/publish
- npm CLI v11.21.3, *Workspaces* — last edited 2026-02-11, accessed 2026-12-08: https://docs.npmjs.com/cli/v11/using-npm/workspaces
- npm, *package.json* — accessed 2026-12-08: https://docs.npmjs.com/cli/v11/configuring-npm/package-json
- Yarn Classic, *Workspaces* — accessed 2026-12-08: https://classic.yarnpkg.com/lang/en/docs/workspaces/
- Changesets v3.1.0, *Getting Started* — accessed 2026-12-08: https://changesets.dev/guide/getting-started
- Changesets, *Versioning and Publishing* — accessed 2026-12-08: https://changesets.dev/guide/versioning-and-publishing
- Changesets, *Automating Changesets* — accessed 2026-12-08: https://changesets.dev/guide/automating
- release-please, repository README — accessed 2026-12-08: https://github.com/googleapis/release-please
- release-please, *Manifest releaser* — accessed 2026-12-08: https://github.com/googleapis/release-please/blob/main/docs/manifest-releaser.md
- Semantic Versioning 2.0.0 — accessed 2026-12-08: https://semver.org/
- Node.js, *Modules: Packages* — accessed 2026-12-08: https://nodejs.org/api/packages.html

Pages change without a version bump. Record the access date with every citation and re-check before making a claim about a major you have not inspected.
