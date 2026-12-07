# Reproducibility

An install is reproducible when the same manifest, lockfile, manager version, and registry produce the same dependency graph on any machine. Everything else is a future incident.

## The authoritative set

| Artifact | Role |
|---|---|
| Manifest | Declares intent and allowed ranges |
| Lockfile | Records the exact resolved graph and integrity metadata |
| Manager and version | Determines resolution and lockfile format |
| Registry configuration | Determines where packages resolve from |
| Runtime version | Determines engine and native-build compatibility |

All five must be pinned or recorded. A committed lockfile with a floating manager version is not reproducible in practice.

## Lockfile policy

- Commit one lockfile per project, in the format of the declared manager.
- Never commit two lockfiles for the same ecosystem in the same project. Remove a stray one only with approval, after confirming nothing uses it.
- CI installs from the lockfile in frozen mode. A lockfile that does not match the manifest fails the build instead of silently resolving.
- Do not regenerate the lockfile to "make CI pass" without reviewing the diff and the reason.
- Review lockfile diffs like code: unexpected packages, changed integrity hashes, and changed registry URLs are findings.

## Version policy

**Applications** usually pin exact versions or narrow ranges and commit the lockfile. Deployments need the same graph every time.

**Libraries** usually declare compatible ranges so consumers can deduplicate, while testing against the lowest and highest supported versions.

Common policy:

- Pin the runtime and package manager in a toolchain or engines field.
- Use the ecosystem's standard range syntax; do not invent a scheme.
- Keep development tools on the same policy as production dependencies unless the project says otherwise.
- Treat a major upgrade as a scheduled decision, not a side effect of an install.

## Frozen installs

Every CI and deployment install should be frozen to the lockfile:

- npm: `npm ci`
- pnpm: `pnpm install --frozen-lockfile`
- Yarn modern: `yarn install --immutable`
- Yarn classic: `yarn install --frozen-lockfile`
- Python: install from a fully pinned, hashed lock produced by the project's tool
- Go: module verification with the committed sum file
- Cargo: `--locked`
- Composer: `composer install` from the committed lock

Confirm flags against the detected version; they change between majors.

## Registry consistency

- Record which registry each scope resolves from, including private scopes.
- Do not embed credentials in URLs, lockfiles, or project files. Use the environment's authentication mechanism.
- A lockfile that resolves a public package to a private mirror, or the reverse, is a finding.
- Prefer a single registry per dependency graph unless the project deliberately splits scopes.

## Integrity and install-time code

- Integrity hashes in the lockfile are the baseline check that the artifact matches what was reviewed.
- A missing or changed hash for an unrelated package is a supply-chain signal, not noise.
- Install scripts execute during installation. Review new packages with install hooks, and prefer disabling scripts where the ecosystem and project allow it.
- Provenance and signature verification are stronger than a hash when the registry supports them. Use them when available; record when they are not.

## CI and container builds

- Cache dependencies by lockfile hash, not by a time window.
- Build images with the same frozen install path as CI.
- Record the base image and runtime version; a floating base image defeats lockfile pinning.
- Do not run an install that updates the lockfile inside a release build; it hides drift.
- Keep the install log; it is evidence of what actually resolved.

## Drift detection

Signs that reproducibility has broken:

- Two machines resolve different versions from the same commit.
- CI passes a lockfile check locally but resolves differently in CI.
- A dependency appears without a manifest change.
- An install takes a different path after a registry outage.
- `latest` or an open range is used in a deployment path.

Response: freeze the install, compare the resolved graphs, restore the authoritative lockfile, and identify which of the five artifacts changed.

## Verification

A reproducible install can be demonstrated by:

1. Starting from a clean checkout and cache.
2. Running the frozen install command.
3. Comparing the resulting dependency tree or lockfile hash with the committed one.
4. Running the build and tests.

Record the command and the comparison. If the check cannot be run in this environment, say so; do not infer reproducibility from a successful local install with a warm cache.
