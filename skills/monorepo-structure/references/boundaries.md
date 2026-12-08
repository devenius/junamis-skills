# Boundaries: classifying nodes and choosing what to extract

## When to load this reference

Load when you must decide whether code belongs in an app, a service, a package or a contract; when a package is being created or merged; or when an existing repository has nodes that no longer match their purpose. Use it before designing entry points or enforcement.

## Classification questions

Ask these in order. The first "yes" sets the default.

| Question | Classification | Default location |
|---|---|---|
| Does it render a user-facing surface or own a product's composition? | Application | `apps/<name>` or the repository's app root |
| Does it run independently and expose an API or process work? | Service | `services/<name>` or the repository's service root |
| Is it shared code with at least one consumer outside its own folder? | Package or library | `packages/<name>` or the repository's package root |
| Is it only types, schemas or a generated client describing a boundary? | Contract | A contract package, separate from runtime code |
| Is it only used to build, test, lint or release? | Tooling | A tooling package or root tooling directory |
| Is it only used by tests? | Fixture | A test or end-to-end fixture node |

A node can change classification. A package that starts acquiring routes or deployment configuration is becoming an app. An app that other apps import is becoming a package with a hidden second consumer. Reclassify before adding more code.

## Boundary type decision

| Shared concern | Boundary | Reason |
|---|---|---|
| A type or interface used by two consumers | Contract package | One producer, no runtime coupling, cheap to adopt |
| A schema plus parser/validator | Contract package with isolated runtime dependencies | Consumers need the same validation behavior, not a copy |
| A generated API client | Generated package owned by the API producer | The producer controls compatibility and regeneration |
| A UI component library | Package with an explicit entry surface | Apps compose it; it must not import app routing or data clients |
| A domain rule used by two apps | Domain package | It has behaviour and needs an owner; a generic utility would hide it |
| A helper used once | App-local module | Extraction adds install, build and ownership cost without a second consumer |
| A CLI or script used by CI only | Tooling package | It is not shipped at runtime and should not be imported by apps |
| A database schema and migrations | Owning service or data package | Runtime and migration ordering belong with the data owner |

## Allowed matrix rationale

The matrix in the main skill is a default, not a law. Its purposes:

- **Apps do not import apps.** A product's routes, state and configuration are not a library. Share the domain or UI part instead.
- **Services do not import services.** A network or contract boundary keeps deployment and failure domains separate.
- **Packages may depend on packages, acyclically.** Reuse is allowed; a cycle means the split is wrong.
- **Contracts are leaves.** A contract that imports a framework, database driver or app code cannot be adopted without dragging that dependency along.
- **Tooling and fixtures are not runtime.** Production code importing a test fixture or build tool is a packaging defect waiting to happen.

If the repository needs an exception, write it down with the consumer, the reason, the owner and the expiry. An exception that is not visible in the same place as the rule will be forgotten.

## Boundary tests

A boundary is real only when a check can fail. Choose at least one:

| Test | What it catches | Limitation |
|---|---|---|
| Import-graph scan | Source imports that cross a forbidden edge | May miss dynamic imports or generated code |
| Package-manager dependency check | Undeclared dependencies and phantom resolution | Does not see type-only or path-alias imports |
| Public-entry resolution test | Consumers importing internals or missing subpaths | Only covers the paths tested |
| Task-runner project graph | Edges the runner infers from source and config | Inference may differ from the declared manifest |
| Bazel visibility | Dependencies outside an allowed package group | Only for Bazel-built targets |
| Review routing | A change that should have had an owner | Does not prevent the merge by itself |

Combine a mechanical check with ownership. A lint rule without an owner produces suppressed warnings; an owner without a rule produces review fatigue.

## Migration of a boundary

1. Capture the current violations as a baseline so new violations fail immediately.
2. Create the target package or contract with its public entry.
3. Move the smallest shared unit and update one consumer.
4. Verify the consumer through the public entry, not through a relative path.
5. Repeat for the remaining consumers.
6. Remove the old path and the baseline exceptions.
7. Re-export the graph and check for new cycles.

Do not move ten packages and then discover that the new entry surface is wrong. Move one, prove the shape, then scale.

## Traps

- **Package-per-folder.** Folders are not boundaries. A package needs an independent consumer, owner, release unit or build reason.
- **Shared by name only.** A package called `shared` or `utils` has no domain and therefore no owner. Name the capability.
- **Contract with runtime.** A contract that imports a framework or a database driver is a runtime package in disguise.
- **App as library.** Another app importing an app's component creates a hidden product dependency and bypasses the app's release boundary.
- **Fixture leakage.** Test helpers imported by production code ship test data and dependencies to users.
- **Ownership by folder.** A team owning a top-level folder may not own the packages inside it. Map owners to nodes.

## Reporting template

State: the node classification table; the chosen boundary type for each shared concern; the allowed edges; the test that enforces each edge; the baseline violations; the migration order; and the owner of each exception. Record what was inspected and what remains unenforced.

## Sources

- Nx, *Explore your Workspace* and *Enforce Module Boundaries*, living documentation — projects, graph-derived dependencies, tags and constraint enforcement. https://nx.dev/docs/features/explore-graph, https://nx.dev/docs/features/enforce-module-boundaries — accessed 2026-12-08.
- Bazel, *Visibility* — package and subpackage visibility, package groups and transitive visibility. https://bazel.build/concepts/visibility — accessed 2026-12-08.
- Yarn, *Workspaces*, documentation for 4.19.0-dev — packages grouped by shared project concerns. https://yarnpkg.com/features/workspaces — accessed 2026-12-08. Retrieved 2026-12-08.
