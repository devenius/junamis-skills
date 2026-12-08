# Runtime versions

One runtime can have four different versions at once. Detection records all four and never substitutes one for another.

## The four views

| View | Source | Answers |
|---|---|---|
| Declared | Manifest fields, version files, policy docs | What the project intends to support |
| Resolved | Lockfile, toolchain file, resolved graph | What a reproducible install would use |
| Installed | Read-only version command on this machine | What is available right now |
| CI | Workflow setup steps, container images | What the pipeline actually tests and ships |

A mismatch between views is a finding, not an error to hide. Classify it:

- **Harmless drift:** installed patch differs from declared patch; both inside the range.
- **Environment bug:** installed version is outside the declared range, so local results are not representative.
- **Stale declaration:** the project moved on but the manifest or version file was not updated.
- **Real incompatibility:** declared and CI majors differ, or the lockfile resolves outside the declared range.
- **Unknown:** a source could not be read.

## Version file precedence

Many tools read many files. Precedence is tool-specific, so report which tool would read which file rather than assuming one universal order.

| File | Read by (examples) | Notes |
|---|---|---|
| `.nvmrc` | nvm, fnm, some CI setup actions | Node version string, often a major |
| `.node-version` | fnm, nodenv, asdf plugin, some CI actions | Same content convention as `.nvmrc` |
| `.tool-versions` | asdf, mise (as a supported file) | Lines of `tool version`; can hold several tools |
| `.python-version` | uv, pyenv, mise | May hold a version or a range depending on tool |
| `mise.toml` | mise | `[tools]` table; can include `.tool-versions` semantics |
| `rust-toolchain.toml` | rustup, Cargo | `channel`, `components`, `targets` |
| `global.json` | .NET SDK | `sdk.version` and `rollForward` |
| `.ruby-version` | rbenv, asdf plugin, mise | Ruby interpreter |
| `go.mod` `go`/`toolchain` | Go | Minimum language version and preferred toolchain |
| `package.json` `engines`/`packageManager` | npm/pnpm/yarn/corepack | Advisory or enforced depending on settings |
| `Dockerfile` base image | Container build | Bundled runtime may differ from all of the above |

Rules:

- asdf reads `.tool-versions`; it reads `.nvmrc` only if the plugin and `legacy_version_file` allow it. Do not assume asdf sees `.nvmrc`.
- mise reads `.tool-versions` directly but reads `.nvmrc`, `.python-version` and similar idiomatic files only when enabled for the tool.
- corepack and `packageManager` govern the Node package manager, not Node itself.
- A Docker base image can pin a runtime that no manifest mentions. Record it.

## Reading version files safely

Version files are one line of version data and are safe to read. They are not secret files. Still, do not print any adjacent environment or registry configuration.

```bash
for f in .nvmrc .node-version .python-version .ruby-version .tool-versions rust-toolchain.toml global.json mise.toml; do
  [ -f "$f" ] && echo "== $f" && sed -n '1,40p' "$f"
done
```

Read `package.json` fields directly instead of assuming:

```bash
node -e 'const p=require("./package.json"); console.log(p.engines, p.packageManager, p.workspaces)'
```

Only run a version command for a runtime the project claims, and only if it is already installed:

```bash
node --version; pnpm --version; python3 --version; go version; cargo --version; java -version
```

Record the command, the output and the date. Do not install a runtime to fill a column; write `unknown` instead.

## CI versions

CI is often the only place the intended version is written down. Read:

- The runtime setup step (`actions/setup-node` with `node-version` or `node-version-file`, `setup-python`, `setup-go`, `dtolnay/rust-toolchain`, `actions/setup-java`).
- The package-manager setup (corepack, a pnpm action, a version in `packageManager`).
- Container images used by jobs or services.
- Matrix values, which show the tested range rather than one version.

Record the file and line. A CI version that differs from the declared range is a finding.

## Reconciliation table

```markdown
| Component | Declared | Resolved | Installed | CI | Status | Governs | Action |
|---|---|---|---|---|---|---|---|
| Node.js | >=20 (engines) | 20.11 (nvmrc) | 22.3 | 20.x (setup-node) | environment bug | declared + CI | align local |
| pnpm | 9.1.0 (packageManager) | 9.1.0 (lockfile) | 9.0.6 | 9.1.0 | harmless drift | packageManager | upgrade local |
| Go | 1.22 (go.mod) | 1.23 (toolchain) | 1.23.1 | 1.23 | stale declaration | CI/toolchain | update go.mod |
```

For each row, state which source governs the task and why. Do not change anything during detection.

## Common traps

- Quoting an installed version as the project's requirement.
- Treating `.nvmrc` as universal; many tools ignore it.
- Missing `.tool-versions` when both it and `.nvmrc` exist.
- Reading `engines` as enforced when it is advisory.
- Ignoring the Docker base image.
- Reading a `go` directive as an upper bound.
- Assuming CI uses the version in the manifest.
- Printing environment values while checking runtime configuration.
