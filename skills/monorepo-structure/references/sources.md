# Structure sources and evidence register

## When to load this reference

Load when you need the dated source behind a boundary, ownership or visibility claim; when a tool's version changes the advice; or when you must record what was actually inspected. The main skill and the other references cite these sources in context.

## Register

| Source | Version or state | Used for | Accessed |
|---|---|---|---|
| GitHub, *About code owners* | Current documentation | `CODEOWNERS` locations, precedence, access, syntax, branch protection | 2026-12-08 |
| Nx, *Enforce Module Boundaries* | Living documentation; Nx 24.1.1 reference anchor | Tag-based dependency constraints, non-JavaScript conformance | 2026-12-08 |
| Nx, *Explore your Workspace* | Living documentation | Project graph from source, installed dependencies and TypeScript config | 2026-12-08 |
| Bazel, *Visibility* | Current documentation; load visibility as of 6.0 | Target, transitive and load visibility, package groups | 2026-12-08 |
| Node.js, *Modules: Packages* | v26 documentation | `exports`, subpaths and encapsulation | 2026-12-08 |
| TypeScript, *Project References* | Last updated 2026-12-07 | Build-order edges and declaration boundaries | 2026-12-08 |
| pnpm, *Workspaces* | Living documentation; 12.26.0 (2026-12-02) reference anchor | Local package linking that boundaries must account for | 2026-12-08 |
| Cargo, *Workspaces* | Current Cargo Book | Path dependencies and workspace membership | 2026-12-08 |

## Version boundaries

- **Nx.** Tags and constraint configuration are plugin- and version-dependent. Nx 24.1.1 is the reference anchor; confirm the installed major and whether JavaScript lint, Oxlint or the Conformance plugin enforces the rule. Oxlint's JavaScript plugin API is documented as outside its semantic-versioning policy.
- **Bazel.** Target visibility and load visibility are separate. Load visibility exists as of Bazel 6.0; older workspaces do not have it.
- **Node.js.** `exports` encapsulation behavior depends on the Node line. Older lines and bundlers can differ; test the packed artifact with the supported consumer modes.
- **TypeScript.** Project references require `composite` and declaration settings that vary with compiler defaults. TypeScript 6.0 changed several defaults; confirm the installed compiler.
- **GitHub.** `CODEOWNERS` behavior depends on repository visibility, plan, rulesets and whether code-owner review is required. The file must be on the base branch to route reviews.

## What was verified

- The package graph distinction between project graph and task graph, and the fact that Nx derives project dependencies from source and configuration.
- Tag-based boundary constraints as a documented Nx mechanism, including a non-JavaScript conformance path.
- Bazel's public, private, package and subpackage visibility forms, package groups, transitive visibility and load visibility.
- `CODEOWNERS` search order, last-match precedence, write-access requirement, lack of negation, size limit and branch-protection interaction.
- Node's `exports` encapsulation as the runtime enforcement point for public entries.

## What was not verified

- No live repository was inspected for this skill.
- No boundary lint rule, graph export, ownership check or packed artifact was executed.
- No external skill, template, configuration or `CODEOWNERS` file was copied or bundled.
- The installed Nx, Bazel, Node, TypeScript, pnpm and Cargo versions in a target repository were not detected.

## Evidence template

```text
Repository and revision:
Node and advertised type:
Intended edge per matrix:
Observed specifier or edge:
Enforcement mechanism and result:
Owner and review route:
Generated artifact and producer (if any):
Commands run:
Unverified:
```

A boundary claim without the observed edge and the enforcement result is an opinion, not evidence.

## Sources

- All register entries above, each opened and dated 2026-12-08. The register is the source list for this reference.
