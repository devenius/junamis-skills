# Sources

All sources below were opened on 2026-12-08 unless a row says otherwise. Standards and documentation change; re-check before relying on a detail in a deliverable.

## Primary sources

| Source | URL | What it supports | Caveat |
|---|---|---|---|
| RFC 2119 | https://www.rfc-editor.org/rfc/rfc2119 | MUST / SHOULD / MAY requirement levels | Best Current Practice, 1997 |
| RFC 8174 | https://www.rfc-editor.org/rfc/rfc8174 | Only uppercase key words carry the BCP 14 meaning | Updates RFC 2119, 2017 |
| Agent Skills specification | https://agentskills.io/specification | Frontmatter, activation description, references | Living specification |
| pyproject.toml specification | https://packaging.python.org/en/latest/specifications/pyproject-toml | `[project]` metadata, dependencies, `requires-python`, `dynamic` | Python packaging standard |
| PEP 621 | https://peps.python.org/pep-0621/ | Storing project metadata in `pyproject.toml` | Python standard |
| npm package.json | https://docs.npmjs.com/configuring-npm/package-json/ | `engines`, `devEngines`, `packageManager`, `workspaces` | npm CLI 12 docs |
| pnpm Workspace | https://pnpm.io/workspaces | Workspace definition as a project constraint | pnpm 12.x docs |
| GitHub Actions workflow syntax | https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax | CI checks as constraints and evidence | GitHub Actions |

## First-party sources

| Source | Date | What it supports |
|---|---|---|
| `skills/project-discovery/SKILL.md` | 2026-12-08 | Family method: evidence over guesses, constraints and acceptance criteria, names-only environment inspection |
| the capability plan (promoted 2026-12-08; plan removed) | 2026-12-07 | Scope: acceptance criteria, constraints, non-goals, ambiguity |
| `catalog/skills.yaml` | 2026-12-08 | Kind, category, family, related IDs |
| `catalog/external-skills.yaml` | 2026-12-08 | `pocock-requirements` metadata (repository, selectors, license, disabled by default) |

## External recommendations

`pocock-requirements` is listed in `catalog/external-skills.yaml` as applicable to this skill and to `software-architecture`. It is optional, disabled by default and never bundled. Its selectors and license were verified upstream on 2026-12-07 by the catalog maintainers; this skill did not fetch or copy its content.

## Not used as sources

- Blog posts about requirements or user stories. Useful for orientation, not authority.
- Search-result snippets. Only opened pages are cited.
- Any external skill content. Recommendations are links, never payloads.

## Version policy

The method is standards-based and runtime-agnostic. Requirement keywords follow BCP 14; project constraints follow the versions discovered in the project. When a constraint depends on a tool version, cite the version found in the repository and the source above with its check date.
