# Resolution differences

The same graph can resolve to different versions because each ecosystem uses a different algorithm. Predict the winner before you change a range.

## The main algorithms

### Minimal version selection (Go)

- Each `go.mod` lists minimum requirements.
- The build list is the **maximum of the minimums**, not the newest available.
- Consequence: adding a dependency can raise a transitive version even if you did not ask for it, and an old direct requirement can still pull a newer transitive.
- Major versions coexist via path suffixes (`/v2`).
- `go.sum` is a content-hash record, not a resolved tree.

Diagnose with `go mod graph`, `go list -m all` and `go mod why -m <module>`.

### Nearest wins (Maven)

- For a conflict, the dependency nearest to the root in the graph wins; at equal depth, the first declaration wins.
- `dependencyManagement` and BOM imports override the graph explicitly.
- Consequence: a shallow old version can beat a deep new one. `mvn dependency:tree -Dverbose` shows omitted-for-conflict entries.

### Highest version (Gradle default)

- By default Gradle resolves a conflict to the highest version requested.
- Constraints, platforms, `resolutionStrategy` (`force`, `failOnVersionConflict`) and rich versions change this.
- Consequence: a transitive can silently upgrade a direct dependency. `dependencyInsight` shows why a version was selected.

### Unification by semver compatibility (Cargo)

- Cargo unifies versions that are semver-compatible into one; incompatible majors can coexist (e.g. `serde 1.x` and `serde 2.x` would be separate).
- A bare version is caret. The 0.x rule makes `0.2.3` compatible with `0.2.x` only.
- `[patch]` replaces a source globally; `cargo update -p` moves one package.
- `cargo tree -d` lists duplicates.

### Backtracking (pip, Poetry, uv)

- The resolver tries candidate versions and backtracks on conflict.
- pip can end on an older version than expected; Poetry and uv resolve the whole lock at once.
- Markers (`python_version`, `sys_platform`, `extra`) mean one lock can describe several environments; uv's lock is universal, Poetry records markers, and pip's requirements are environment-specific.

### Lowest applicable (NuGet) and direct-wins

- A direct `PackageReference` takes precedence over a transitive one for the same package.
- For a direct reference, NuGet prefers the lowest version that satisfies the range; floating versions and central package management change the candidate.
- Verify with `dotnet list package --include-transitive`.

### Pessimistic operator (RubyGems)

- `~> 1.2` means `>= 1.2, < 2.0`; `~> 1.2.3` means `>= 1.2.3, < 1.3`. It differs from npm's caret.

## Comparison table

| Ecosystem | Conflict rule | Lockfile records | Major versions coexist? |
|---|---|---|---|
| npm/pnpm/Yarn/Bun | peer + range satisfaction, tool-specific dedupe | resolved tree + integrity | Yes, nested |
| Cargo | unify semver-compatible | resolved tree + checksums | Yes |
| Go | max of minimums (MVS) | hashes only | Yes, path suffix |
| pip | backtracking | none natively | Depends on marker/version |
| uv/Poetry | solve whole graph | full resolution + hashes | Depends on markers |
| Bundler | full Gemfile solve | resolved tree + platforms | Yes, when required |
| Composer | SAT-like solve | resolved tree + hashes | Yes |
| Maven | nearest wins | none | No, one version per GA |
| Gradle | highest (default) | optional lock | No, one version per module |
| NuGet | direct wins, lowest applicable for direct | optional lock | No, one version per id |

## Practical implications

- Do not copy a range from one ecosystem to another and expect the same behavior.
- Before upgrading, ask "who will win the conflict?" For Maven, inspect depth. For Gradle, inspect the requested versions. For Go, remember MVS. For Cargo, expect unification.
- When you override, state which algorithm you are bypassing.
- When you pin, pin the resolved version (or use a lockfile), not only the manifest range.
