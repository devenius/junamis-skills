# Sources

All sources below were opened on 2026-12-08 unless a row says otherwise. Tool behavior and file formats change; re-check before relying on a detail in a deliverable.

## Primary sources

| Source | URL | What it supports | Caveat |
|---|---|---|---|
| Agent Skills specification | https://agentskills.io/specification | Frontmatter, directory naming, references | Living specification |
| npm package.json | https://docs.npmjs.com/configuring-npm/package-json/ | `engines`, `devEngines`, `packageManager`, `workspaces`, script defaults | npm CLI 12 docs |
| npm package-lock.json | https://docs.npmjs.com/cli/configuring-npm/package-lock-json/ | `lockfileVersion`, resolved tree | npm CLI 12 docs |
| npm Workspaces | https://docs.npmjs.com/cli/using-npm/workspaces/ | Workspace linking and root lockfile | npm CLI 12 docs |
| pnpm Workspace | https://pnpm.io/workspaces | `pnpm-workspace.yaml`, `workspace:` protocol | pnpm 12.x docs |
| pnpm Settings | https://pnpm.io/settings | pnpm reads the workspace from `pnpm-workspace.yaml` | Behavior differs across pnpm majors |
| Yarn: yarn.lock | https://classic.yarnpkg.com/en/docs/yarn-lock/ | Lockfile role, top-level scope | Yarn classic docs; Berry differs |
| uv: Structure and files | https://docs.astral.sh/uv/concepts/projects/layout | `uv.lock`, `.python-version`, project layout | uv evolves quickly |
| uv: Resolution | https://docs.astral.sh/uv/concepts/resolution | Universal resolution, versioned lockfile schema | Lockfile schema is part of the public API |
| Poetry: Basic usage | https://python-poetry.org/docs/basic-usage | `poetry.lock` role | Poetry 2.x docs |
| Poetry: CLI | https://python-poetry.org/docs/cli | `poetry check --lock`, `poetry lock` | Poetry 2.x docs |
| pyproject.toml specification | https://packaging.python.org/en/latest/specifications/pyproject-toml | `[project]`, entry points, `requires-python` | Python packaging standard |
| PEP 621 | https://peps.python.org/pep-0621/ | Project metadata in `pyproject.toml` | Python standard |
| Go Modules Reference | https://go.dev/ref/mod | `go.mod`, `go.sum`, build list | Go toolchain behavior |
| go.mod reference | https://go.dev/doc/modules/gomod-ref | `module`, `go`, `toolchain`, `require`, `replace`, `exclude` | Go toolchain behavior |
| Cargo Book: Manifest format | https://doc.rust-lang.org/cargo/reference/manifest.html | `[package]`, `[workspace]`, `rust-version`, `edition`, targets | Follows the stable Cargo book |
| Cargo.toml vs Cargo.lock | https://doc.rust-lang.org/stable/cargo/guide/cargo-toml-vs-cargo-lock.html | Manifest versus lockfile | Follows the stable Cargo book |
| asdf: Versions | https://asdf-vm.com/manage/versions.html | `.tool-versions` read/write semantics | asdf version shown on the site at check time |
| asdf: Introduction | https://asdf-vm.com/guide/introduction.html | One `.tool-versions` per project; legacy version files | asdf configuration dependent |
| mise.toml | https://mise.jdx.dev/configuration.html | `[tools]`, config files, idiomatic version files | mise releases frequently |
| GitHub Actions workflow syntax | https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax | CI runtime setup, commands, matrix | GitHub Actions |
| Semantic Versioning 2.0.0 | https://semver.org/spec/v2.0.0.html | Version and range interpretation, prerelease ordering | Semver is not every ecosystem's range syntax |

## First-party sources

| Source | Date | What it supports |
|---|---|---|
| `skills/project-discovery/SKILL.md` | 2026-12-08 | Family method: evidence, four version views, names-only environment inspection, read-only defaults |
| the capability plan (promoted 2026-12-08; plan removed) | 2026-12-07 | Scope: manifests, lockfiles, runtime versions, configuration, entrypoints |
| `library/skills/stack-detect/SKILL.md` (v1.2.0) legacy note | 2026-12-07 | `library/skills/stack-detect/SKILL.md` knowledge: detect the real stack from manifests, never from a word in the request |
| `catalog/skills.yaml` | 2026-12-08 | Kind, category, family, related IDs |

## Not used as sources

- Blog posts and third-party guides about version managers or lockfiles. Useful orientation, not authority.
- Search-result snippets. Only opened pages are cited.
- Any external skill content. Recommendations are links, never payloads.

## Version policy

This skill is runtime-agnostic. It anchors on file formats and tool behavior rather than one product version, and marks ecosystem-specific advice as version-dependent. When a claim depends on a tool version, cite the version discovered in the project and the source above with its check date.
