# Artifact boundaries and deployable units

## When to load this reference

Load this when deciding which packages become independently deployed artifacts, what a deployable contains, how to identify and promote it, or how to keep independent rollback when several apps share code.

## What counts as a deployable

A deployable is a unit that has its own runtime, release cadence and rollback boundary.

| Unit | Deployable? | Reason |
|---|---|---|
| Web app or API service | Yes | Own runtime and traffic |
| Background worker or scheduled job | Yes | Own process and failure domain, even without HTTP |
| Static site or documentation bundle | Yes | Own artifact and hosting target |
| Shared UI or utility library | No, unless it runs as a service | Compiled or bundled into consumers |
| Shared type or schema package | Usually no | Consumed at build time; may warrant a versioned contract |
| Internal CLI used in CI | No, unless distributed | Tooling, not a deployed runtime |
| Database migration job | Treated separately | Runs once against shared state; needs its own ordering |

A service that other services call over the network is a deployable even if it lives in the same repository. A library with its own published version is a package release, not a deployment.

## Artifact shape

| Deployable | Typical artifact | Identity |
|---|---|---|
| Containerized service | Image | Digest |
| Serverless function | Function archive or image | Digest or object version |
| Static site | Content-addressed bundle | Content hash |
| Node or JVM service | Build archive plus runtime | Archive hash plus lockfile |
| Scheduled job | Image or archive | Same as its runtime |

Pick one identity and use it through promotion. A tag, branch name or build number is a label, not an identity, unless the platform guarantees immutability.

## Build once, promote

```text
commit ──► build ──► artifact digest ──► staging ──► approval ──► production
```

Rules:

- One artifact per deployable per commit. Building again for another environment creates different bytes.
- The tested artifact is the promoted artifact. Record the digest in the promotion record.
- Configuration is injected at deploy time, not baked into the artifact. If a value must be baked, it belongs to the artifact's build inputs and must be recorded.
- Retention keeps the current and previous known-good artifact for every production deployable, plus the evidence needed to explain them.

Rebuilding is acceptable only when the build is reproducible and the platform proves byte equality. In practice, promote the digest.

## What goes into a deployable

For each deployable, record:

- source packages bundled or installed at runtime;
- runtime dependencies and their lockfile;
- build-time generated code;
- static assets, templates and migrations shipped with it;
- configuration keys it reads, and which are required;
- health and readiness endpoints or signals;
- the version and commit it exposes at runtime.

A shared package that is bundled into three deployables produces three copies of that code. That is normal. The consequence is that a change to it requires three releases, not one library release.

## Independent versus coordinated release

| Situation | Release model | Consequence |
|---|---|---|
| Library bundled into apps | Apps release independently | Each app must pick up the new library version |
| Shared service with a stable API | Service and consumers release independently | Contract must tolerate version skew |
| Breaking API or event change | Coordinated or expand/contract | Order matters; rollback may need both sides |
| Shared database schema | Migration sequence across deployables | Schema is the coupling point |
| Atomic multi-service invariant | Lockstep or a compatibility layer | Larger blast radius; harder partial recovery |

Prefer independent release with tolerant readers. Use lockstep only when the contract genuinely cannot tolerate skew.

## Artifact manifest

Keep a machine-readable or reviewable manifest per release:

| Field | Example content |
|---|---|
| Deployable | Name and environment |
| Artifact | Digest or content hash |
| Source commit | Full SHA |
| Build inputs | Lockfile hash, base image, toolchain version |
| Bundled packages | Internal package names and versions |
| Configuration | Keys and source, not secret values |
| Migration revision | Schema version expected |
| Test evidence | Contract and integration results |
| Rollback target | Previous digest and schema compatibility |

The manifest is what makes a mixed-version incident diagnosable.

## Selection mapping

Affected deployment selection is a second projection of the package graph.

1. Start from changed packages.
2. Add reverse dependencies.
3. Map each affected package to the deployables that bundle or run it.
4. Add deployables that consume a changed contract or schema.
5. If the mapping is incomplete, fall back to all deployables and record why.

A package used only in tests does not select a deployable. A root tooling change may select all deployables if it changes the build. A shared type package selects every deployable that compiles it and every service that exchanges the shape at runtime.

## Verification

- Every deployable has one artifact identity and one retention location.
- The manifest lists bundled packages and versions.
- The promoted digest equals the tested digest.
- A synthetic shared-package change selects every consumer.
- A leaf change selects only its deployable.
- The previous artifact is available and its schema expectation is recorded.
- No deployable is built from a mutable tag or a dirty tree.

## Sources

- The Twelve-Factor App, *Build, release, run* (accessed 2026-12-08): https://12factor.net/build-release-run — one build, immutable release, separate run stage.
- The Twelve-Factor App, *Config* (accessed 2026-12-08): https://12factor.net/config — configuration outside the artifact.
- SLSA, *Specification v1.2* (accessed 2026-12-08): https://slsa.dev/spec/v1.2/ — provenance and artifact integrity.
- Kubernetes, *Deployments* (accessed 2026-12-08): https://kubernetes.io/docs/concepts/workloads/controllers/deployment/ — revision and rollout identity for containerized deployables.
- Turborepo, *Caching* (accessed 2026-12-08): https://turborepo.com/docs/crafting-your-repository/caching — task outputs that feed deployable artifacts.
- Nx, *Run Only Tasks Affected by a PR* (accessed 2026-12-08): https://nx.dev/ci/features/affected — output dependencies used in selection.

Artifact identity and retention are platform-specific. Confirm the registry or hosting platform's guarantees before treating a label as immutable.
