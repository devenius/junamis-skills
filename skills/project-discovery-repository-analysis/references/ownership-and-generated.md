# Ownership and generated files

Two properties decide whether a file is safe to edit: who owns it and whether a machine wrote it. Both are discoverable from the repository, and both are easy to get wrong from a directory name alone.

## Ownership files

| File | Ecosystem | Meaning |
|---|---|---|
| `CODEOWNERS` | GitHub, GitLab (variant), some other hosts | Path patterns mapped to users or teams for review routing |
| `OWNERS` / `OWNERS_ALIASES` | Kubernetes-style projects, Chromium-derived tooling | Directory-scoped approvers |
| `MAINTAINERS` / `MAINTAINERS.md` | Many open-source projects | Named maintainers, often not path-scoped |
| `package.json` `author`/`maintainers` | npm | Publish metadata, not review routing |
| `pyproject.toml` `[project].maintainers` | Python | Package metadata |
| `go.mod` module path | Go | Repository identity, not a person |

These are different claims. A `CODEOWNERS` line routes review; a `MAINTAINERS` file records stewardship; publish metadata names a package owner. Do not merge them into one "owner" field.

## CODEOWNERS precedence

For GitHub, the documented locations are `.github/CODEOWNERS`, `CODEOWNERS` at the root, and `docs/CODEOWNERS`. GitHub searches them in that order and uses the first file it finds. Within a file, the last matching pattern wins, so catch-all rules belong at the top and specific rules below them.

Consequences for analysis:

- Check all three locations; report which one is active and whether duplicates exist.
- Read the file per branch. A pull request uses the file on its base branch.
- Pattern syntax resembles `.gitignore` but differs: no `!` negation, no `[ ]` ranges, and a leading `#` cannot be escaped to make a literal pattern.
- An owner without write access is listed as an unknown owner and is not requested. A team must be visible and have write access itself.
- The file is limited in size (3 MB on GitHub). Wildcards keep it manageable.

Record the owner for the path you care about by resolving the rules in order, and cite the matching line.

## Ownership gaps

| Gap | Evidence | Report |
|---|---|---|
| No CODEOWNERS at all | None of the locations exist | Unowned; ask the repository owner |
| Path matches only a broad `*` rule | Catch-all line | Effectively owned by the default team |
| Owner is a person, not a team | `@user` | Bus factor and availability risk |
| Team or user no longer exists | Host reports unknown owner, or the handle is stale | Broken routing; needs an update |
| Generated path owned but source unowned | CODEOWNERS covers `dist/` but not the generator | Fix ownership at the source of truth |
| Ownership disagrees with workspace boundary | One team owns several independent packages | Review and release coupling |

## Generated versus hand-written

A generated file is an output. Editing it directly is lost work unless the generator is also changed. Classify with multiple signals, not one.

| Signal | Example | Strength |
|---|---|---|
| Header marker | `@generated`, `DO NOT EDIT`, `This file is auto-generated` | Strong |
| Generator configuration | `buf.gen.yaml`, `openapi-generator-config.yaml`, `codegen.ts` | Strong |
| Build script or task | `make generate`, `pnpm gen`, `cargo xtask codegen` | Strong |
| `.gitattributes` marker | `path linguist-generated=true` | Medium |
| Naming convention | `*.pb.go`, `*_generated.go`, `*.g.dart`, `*.gen.ts` | Medium |
| Committed build output | `dist/`, `build/`, `target/`, `.next/` tracked in VCS | Medium |
| Lockfile | `pnpm-lock.yaml`, `poetry.lock`, `go.sum` | Strong (tool-managed) |
| Vendored tree | `vendor/`, `third_party/` | Strong (upstream-managed) |

For every generated path, record:

1. The path or glob.
2. The generator and its configuration.
3. The source of truth (schema, templates, another package).
4. The regeneration command, if one exists and is safe to state.
5. Whether the output is committed to VCS.

## Editing rules

- Change the source of truth, then regenerate. If regeneration is unavailable, say so and treat a manual edit as a temporary, documented exception.
- Never hand-edit a lockfile. Change the manifest and let the package manager resolve it.
- Do not edit vendored code; patch upstream or use a documented override.
- If a generated file is committed and the generator is missing, that is a finding: the repository cannot reproduce its own output.
- Regeneration can be a mutating command. Get explicit approval before running it in a shared or unfamiliar checkout.

## Report template

```markdown
# Ownership and generated files

## Active ownership file
- Location:
- Duplicates:
- Default rule:

## Ownership by path
| Path | Owner | Matching line | Gap |

## Generated artifacts
| Path | Generator | Source of truth | Regenerate | Committed | Confidence |

## Hand-written exceptions
| Path | Why it is hand-written | Risk |
```

## Common traps

- Reading only the root `CODEOWNERS` and missing the active `.github/` copy.
- Assuming the first matching pattern wins; on GitHub the last match wins.
- Treating a generated header as a comment to delete.
- Editing `dist/` because it is the only place the behavior appears.
- Assuming `vendor/` is project code because it is committed.
- Regenerating during analysis and changing the working tree.
