# Dependency graph

The dependency graph answers two different questions that are easy to conflate: what the project *declares* it needs, and what the code *actually* imports. Repository analysis records both and treats a mismatch as a finding.

## Two graphs

| Graph | Source | Answers |
|---|---|---|
| Declared | Manifests, workspace files, lockfile headers | What the project says it depends on, and in which group |
| Observed | Import/require statements, build files, framework conventions | What the code actually reaches |
| Resolved | Lockfiles, vendor directories, module cache | Which exact versions a build would use |
| CI | Workflow files, scripts | What the pipeline installs and runs |

Do not collapse them. A declared-but-unused dependency, an imported-but-undeclared dependency, and a lockfile that resolves outside the declared range are three different findings.

## Internal versus external

- **Internal edge:** one workspace member depends on another. Record both ends by package name and path, and whether the edge is declared (`workspace:*`, a path dependency, a Go module `replace`, a Cargo path dependency) or only observed.
- **External edge:** a dependency on a registry, git source, local file or system package. Group by runtime, development, build and peer where the ecosystem distinguishes them.
- **Direction:** draw edges from dependent to dependency. The direction is the point of the graph; a flat list hides cycles.

A cycle between workspace packages is not automatically wrong, but it blocks independent builds and deployment ordering, so record it explicitly.

## Evidence per ecosystem

Only run a command if the project already provides the tool and the command is read-only. Otherwise read the file.

| Ecosystem | Declared | Observed | Resolved |
|---|---|---|---|
| Node.js | `package.json` `dependencies`, `devDependencies`, `peerDependencies`, `optionalDependencies`, `workspaces`, `pnpm-workspace.yaml` | `import`/`require`/`export ... from`, dynamic imports, framework config | `pnpm-lock.yaml`, `package-lock.json`, `yarn.lock` |
| Python | `pyproject.toml` `[project].dependencies`, `optional-dependencies`, `[dependency-groups]`, `requirements*.in` | `import`/`from` statements, entry points | `uv.lock`, `poetry.lock`, `requirements.txt` |
| Go | `go.mod` `require`, `replace`, `exclude`, `go.work` | import paths, `internal/` boundaries | `go.sum` |
| Rust | `Cargo.toml` `[dependencies]`, `[workspace.dependencies]`, path deps | `use` statements, crate features | `Cargo.lock` |
| Java/Kotlin | `pom.xml`, `build.gradle(.kts)`, `settings.gradle` | package imports, module descriptors | Gradle/Maven resolution (do not run a build to read it if a lock or catalog exists) |
| .NET | `*.csproj`, `Directory.Packages.props`, `*.sln` | `using`, project references | `packages.lock.json` if present |

Read-only listing tools, only when present: `pnpm -r list --depth -1`, `npm ls --all --package-lock-only`, `go list -m all`, `cargo metadata --no-deps`, `uv tree`, `poetry show --tree`. Confirm the binary and version first; record the command.

## Module boundaries

A dependency graph is only meaningful against boundaries. For each candidate module, collect:

1. Its manifest or build target.
2. Its public surface: exported files, `exports` map, Go `internal/`, Cargo `lib.rs`, Python `__init__.py`.
3. Its declared dependencies, especially edges to sibling modules.
4. Its ownership rule, if any.
5. Whether it is deployed or published independently.

A directory with source but no boundary evidence is a folder, not a module. Say `inferred` if you group it anyway.

## Reading a lockfile without treating it as source

- Identify the lockfile version and the package manager that wrote it.
- Confirm there is exactly one governing lockfile per workspace. Multiple lockfiles for different managers is a risk, not a merge opportunity.
- Do not regenerate, delete or hand-edit a lockfile during analysis.
- The lockfile proves one resolution, not the intent. Read the manifest for intent.

## Cycles, orphans and boundary violations

| Finding | How to detect | Why it matters |
|---|---|---|
| Cycle | Follow edges; look for a path back to the start | Build/deploy ordering, test isolation |
| Orphan | A module with no incoming or outgoing edges | Possibly dead, or wired by convention you missed |
| Undeclared import | Observed edge with no declared edge | Phantom dependency; works locally, fails in CI |
| Declared but unused | Declared edge with no observed use | Maintenance and supply-chain surface |
| Cross-boundary import | Edge that bypasses a public surface or ownership zone | Coupling, review and release risk |
| Version skew | Two members resolve different majors of one external package | Runtime duplication and type mismatch |

## Report template

```markdown
# Dependency graph: <scope>

## Workspace members
| Package | Path | Private/published | Owner |

## Internal edges
| From | To | Declared? | Evidence |

## External edges (grouped)
| Group | Packages | Resolved versions | Source |

## Findings
| Finding | Evidence | Impact | Confidence |

## Cycles / orphans / undeclared imports
```

## Common traps

- Listing dependencies without direction, so the graph cannot show a cycle.
- Treating the lockfile as the declared requirement.
- Missing dynamic imports, generated imports or framework convention-based loading.
- Ignoring development-only edges when judging runtime impact.
- Assuming workspace packages resolve from the registry instead of locally.
- Running an install to "see the tree" in an untrusted repository.
