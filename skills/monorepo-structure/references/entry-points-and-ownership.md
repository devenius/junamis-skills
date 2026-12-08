# Public entry points, generated code and review ownership

## When to load this reference

Load when designing a package's public surface, deciding where generated code lives, writing or repairing `CODEOWNERS`, or checking that a contract change reaches the right reviewers. Use it with the main skill; runtime `exports` implementation belongs to `nodejs-packaging`.

## Entry-point design

| Entry | Use when | Contract consequence |
|---|---|---|
| Root entry `@acme/pkg` | Most consumers need the main capability | The default compatibility surface |
| Explicit subpath `@acme/pkg/schema` | A distinct capability has different dependencies or a different audience | Each public subpath is its own compatibility promise |
| Feature subpath `@acme/pkg/features/*` | The set is intentionally open and every matching file is public | Broad surface; easy to leak internals |
| Internal path `@acme/pkg/internal/*` | Never public unless explicitly documented | Consumers must not depend on it |
| Build path `@acme/pkg/dist/*` | Never | Couples consumers to the build layout |

Design rules:

- Start with one root entry. Add a subpath only for a real consumer need.
- Keep the entry's import graph small; a barrel that re-exports every module slows consumers and hides accidental dependencies.
- Align type and runtime entries so a consumer that resolves types can also resolve the runtime module.
- Document the public surface in the package README or metadata; review it when the package changes.
- Test from a consumer that installs or packs the package, not from a test that imports `src/`.
- Treat a removal or rename as breaking. Keep the old entry for a deprecation window when consumers cannot migrate at once.

## Deprecation of an entry

1. Mark the old entry deprecated in documentation and, where the ecosystem supports it, in the API metadata.
2. Add the replacement entry and migrate at least one real consumer.
3. Keep both entries resolving with the same behaviour for the deprecation window.
4. Remove the old entry only in a planned breaking release with a migration note.
5. Verify the packed artifact contains the replacement and not an accidental internal path.

## Generated code placement

| Generator output | Placement | Commit policy | Owner |
|---|---|---|---|
| Types or client from an internal schema | Contract or generated package | Commit when consumers need it without running the generator | Producer team |
| One-off build artifact | Ignored build directory | Do not commit | Build owner |
| Database migration | Owning data directory | Commit and review with the schema change | Data owner |
| Third-party vendored code | Vendor directory with origin and version | Commit, review as a dependency | Dependency owner |
| Test fixture generated from a sample | Fixture or test data directory | Commit only if reproducible output is impractical | Test owner |

Rules:

- One producer per generated artifact. Two generators writing the same file will conflict.
- Record the source schema, generator name and version, and the command or task that regenerates the output.
- Never hand-edit generated output. If a fix is needed, change the generator or the schema.
- Keep generated output out of the public entry unless it is part of the contract.
- Make regeneration a reviewable diff; a generated file that changes on every run is not reproducible.

## CODEOWNERS mechanics

GitHub uses the first `CODEOWNERS` file it finds in `.github/`, the repository root, or `docs/`, in that order. Facts that change routing:

- The last matching pattern wins. Put broad defaults first and specific package or contract patterns later.
- A pattern with multiple owners requires approval from one of them when code-owner review is required, not all of them.
- Owners must have write access; a team must be visible and have write access even when its members do.
- Negation is not supported. To exclude a path, follow it with a more specific pattern that has the intended owner or no owner.
- A line with invalid syntax is skipped; check the repository's code-owner errors rather than assuming the pattern works.
- The file itself needs an owner, otherwise an ownership change can remove its own reviewer.
- Forks use the base branch's file; code-owner review on a fork pull request depends on the upstream file and access.

## Review routing model

| Change type | Producer reviewer | Consumer reviewer | Platform reviewer |
|---|---|---|---|
| App or service internal | Owning team | None | Only if CI or deploy config changes |
| Package public API | Package owner | At least one consumer for a breaking change | None |
| Contract schema or generated client | Contract producer | At least one consumer representative | None |
| Shared build or test configuration | Tooling owner | None | Platform owner |
| Workspace, lockfile or task-runner config | Platform owner | None | Release owner if publishing changes |
| `CODEOWNERS` or branch protection | Repository administrator | None | Security owner if access changes |
| Generated migration | Data owner | Service owner if the schema serves it | None |

A contract change needs both sides because the producer can see the schema and the consumer can see the usage. Requiring both is not bureaucracy; it is the only way to catch a semantic break that type-checks.

## Ownership coverage checks

- List every node and its owner; find nodes with no pattern or with a broad default only.
- Test a few representative paths and confirm the expected reviewer appears.
- Check for a later pattern that overrides a specific package.
- Confirm every team exists and has write access.
- Confirm the `CODEOWNERS` file has an owner and is protected by review.
- Re-run coverage after adding, renaming or deleting a package.

## Anti-patterns

- **Owner by top-level folder.** `packages/ @platform` makes the platform team the reviewer for every package.
- **Owner by file type.** `*.ts @frontend` ignores which package the file belongs to.
- **Broad default with no exceptions.** `* @one-person` creates a bottleneck and hides gaps.
- **Contract owned only by the producer.** Consumers discover breaks after release.
- **Generated code owned by the consumer.** The consumer cannot fix the generator.
- **Stale team slug.** The pattern looks correct but assigns no reviewer.

## Reporting template

State: each package's public entries; the generated artifacts and producers; the `CODEOWNERS` location and precedence; the routing table; coverage gaps; and the checks run. Record any path whose owner could not be confirmed.

## Sources

- GitHub, *About code owners*, living documentation — file locations and search order, last-match precedence, write access, unsupported syntax, branch protection and fork behavior. https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-code-owners — accessed 2026-12-08.
- Node.js, *Modules: Packages*, v26 documentation — `exports`, subpaths and encapsulation. https://nodejs.org/api/packages.html — accessed 2026-12-08.
- Bazel, *Visibility* — target and load visibility for generated and shared build code. https://bazel.build/concepts/visibility — accessed 2026-12-08. Retrieved 2026-12-08.
