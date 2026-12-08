# Sources

All sources below were opened on 2026-12-08 unless a row says otherwise. Versions and site content change; re-check before relying on a detail in a deliverable.

## Primary sources

| Source | URL | What it supports | Caveat |
|---|---|---|---|
| Agent Skills specification | https://agentskills.io/specification | Frontmatter fields, `name` matching the directory, description limit, reference layout | Living specification; field set may grow |
| pnpm Workspace | https://pnpm.io/workspaces | `pnpm-workspace.yaml`, `packages`, `workspace:` protocol | pnpm 12.x docs; older pnpm versions differ |
| pnpm Settings | https://pnpm.io/settings | pnpm reads the workspace from `pnpm-workspace.yaml`, not `package.json` `workspaces` | Behavior changed across pnpm majors |
| npm Workspaces | https://docs.npmjs.com/cli/using-npm/workspaces/ | `workspaces` field and workspace linking | npm CLI 12 docs |
| npm package.json | https://docs.npmjs.com/configuring-npm/package-json/ | `engines`, `devEngines`, `packageManager`, `workspaces`, script defaults | npm CLI 12 docs |
| GitHub: About code owners | https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-code-owners | CODEOWNERS locations, precedence, per-branch scope, 3 MB limit, syntax differences | GitHub-hosted behavior; other hosts differ |
| GitHub Actions workflow syntax | https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax | `.github/workflows`, triggers, jobs, steps | GitHub Actions only |
| Go Modules Reference | https://go.dev/ref/mod | `go.mod`, module path, `go.sum` hashes | Go toolchain behavior |
| Go: go.mod reference | https://go.dev/doc/modules/gomod-ref | `module`, `go`, `require`, `replace`, `exclude` | Go toolchain behavior |
| Cargo Book: Cargo.toml vs Cargo.lock | https://doc.rust-lang.org/stable/cargo/guide/cargo-toml-vs-cargo-lock.html | Manifest versus lockfile, reproducibility | Cargo version follows the stable book |
| Cargo Book: Manifest format | https://doc.rust-lang.org/cargo/reference/manifest.html | `[package]`, `[workspace]`, `rust-version`, `edition` | Cargo version follows the stable book |
| uv: Structure and files | https://docs.astral.sh/uv/concepts/projects/layout | `pyproject.toml`, `uv.lock`, `.python-version` | uv evolves quickly; lockfile schema is versioned |
| Poetry: Basic usage | https://python-poetry.org/docs/basic-usage | `poetry.lock`, install behavior | Poetry 2.x docs |

## First-party sources

| Source | Date | What it supports |
|---|---|---|
| `skills/project-discovery/SKILL.md` | 2026-12-08 | Family method: evidence over guesses, declared/installed/CI separation, names-only environment inspection, read-only defaults |
| the capability plan (promoted 2026-12-08; plan removed) | 2026-12-07 | Scope: module boundaries, dependency graph, ownership, generated files, entrypoints, CI |
| `catalog/skills.yaml` | 2026-12-08 | Kind, category, family, related IDs |

## Not used as sources

- Blog posts and third-party guides about CODEOWNERS or version managers. They can explain a topic, but the primary documentation above governs.
- Search-result snippets. A claim is cited only from a page that was opened.
- Any external skill content. External recommendations are links, never bundled payloads.

## Version policy

This skill is runtime-agnostic. It anchors on file formats and hosting behavior rather than a product version, and marks ecosystem-specific details as version-dependent. When a claim depends on a tool version, cite the version discovered in the project and the source above with its check date.
