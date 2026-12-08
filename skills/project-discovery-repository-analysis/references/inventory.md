# Bounded inventory

The inventory is the first pass of repository analysis. Its job is to describe the shape of the repository without reading everything in it, and without ever reading secret values. A good inventory is small, reproducible and honest about what it skipped.

## Why bound it

An unbounded walk of a real repository reads vendored dependencies, build output, caches, binaries, minified assets and generated code. That is slow, noisy and risky. Bound the pass by:

1. **Source of truth.** Use the VCS-tracked file list, not the filesystem. Ignored files are not source.
2. **Question scope.** One package, one change, or the whole repository. State it.
3. **Depth.** Manifests and configuration first, entrypoints second, source third, prose last.
4. **Stop rule.** Stop when the question is answered or when the next step would mutate state.

Record the bound in the report so a later reader knows what "complete" meant.

## File classes

| Class | Examples | Read | Never |
|---|---|---|---|
| Manifests | `package.json`, `pyproject.toml`, `go.mod`, `Cargo.toml`, `pom.xml`, `build.gradle`, `*.csproj` | Yes, fully | — |
| Workspace definitions | `pnpm-workspace.yaml`, `go.work`, Cargo `[workspace]`, Gradle `settings.gradle` | Yes | — |
| Lockfiles | `pnpm-lock.yaml`, `package-lock.json`, `yarn.lock`, `uv.lock`, `poetry.lock`, `go.sum`, `Cargo.lock` | Header and top-level fields | Do not treat as editable source |
| Runtime version files | `.nvmrc`, `.node-version`, `.tool-versions`, `.python-version`, `mise.toml`, `global.json` | Yes | — |
| CI and automation | `.github/workflows/*.yml`, `.gitlab-ci.yml`, `Jenkinsfile`, `Makefile`, `justfile`, `Taskfile.yml` | Yes | Do not execute untrusted scripts |
| Ownership | `CODEOWNERS`, `OWNERS`, `MAINTAINERS` | Yes | — |
| Generator config | `codegen.*`, `buf.gen.yaml`, `openapi-generator` config, `Makefile` generate targets | Yes | Do not run the generator without approval |
| Generated output | `dist/`, `build/`, `gen/`, `*.pb.go`, `*.generated.*`, committed bundles | Header only | Do not hand-edit |
| Environment | `.env.example`, `.env.sample`, `*.env.template` | Names only | Never `.env`, `.env.*` with values, secrets, keystores |
| Source | language source files | Targeted | Do not index all of it to answer a boundary question |
| Vendored | `vendor/`, `third_party/`, `node_modules/` | Only if the question is about them | Do not treat as project code |
| Binary/media | images, archives, databases, compiled artifacts | Metadata only | Do not open |

## Safe listing commands

These are read-only and generic. Adapt to the project and never install anything to run them.

```bash
git rev-parse --show-toplevel            # repository root
git status --short                      # pre-existing changes
git ls-files | wc -l                     # tracked file count
git ls-files | sed -n '1,200p'            # first slice
git ls-files | grep -Ei 'manifest|lock|workspace|codeowners|owners|workflow|ci'
git ls-files | grep -Ei '(^|/)\.env'      # names only; do not open value files
git ls-files | grep -Ei '\.(png|jpg|zip|gz|sqlite|db|pdf)$'
```

Prefer `git ls-files` over `find .` because it respects ignore rules and avoids `node_modules` and build trees. If the repository is not a Git checkout, use the project's own ignore file and an explicit exclude list, and say so.

## Secret-safe inspection

- Read **names**, not values. `grep -oE '^[A-Za-z_][A-Za-z0-9_]*=' .env.example` prints names only.
- Do not `cat` a file whose purpose is to hold credentials, even "just to see the format".
- Do not print the process environment, container `env` blocks or CI secret contexts.
- If a value appears accidentally, stop, do not repeat it, redact the artifact, and tell the owner to rotate it.
- Treat a committed secret as an incident finding for `security-secrets`, not as repository analysis.

## What to record per file

A useful inventory row has: path, class, why it matters to the question, confidence (`verified`/`inferred`/`unknown`), and whether it was read or only listed. Keep it in a table, not prose.

```markdown
| Path | Class | Evidence | Read? | Confidence |
|---|---|---|---|---|
| pnpm-workspace.yaml | workspace | packages: ['apps/*', 'packages/*'] | yes | verified |
| packages/api/package.json | manifest | name @acme/api, private | yes | verified |
| .env.example | environment | 14 variable names | names only | verified |
| dist/ | generated | committed bundle | no | inferred |
```

## Report template

```markdown
# Repository inventory: <repo or scope>

Bound: <question, scope, stop rule>
Commands run: <exact read-only commands and date>

## Workspace
- Root manifest:
- Workspace definition:
- Members:

## File classes
| Class | Count | Notable paths |

## Entrypoints and CI
| Kind | Path | Trigger or command |

## Environment contract (names only)
| Name | Declared in | Read by |

## Not inspected
| Path or area | Why | What would unblock it |

## Confidence
verified: ... | inferred: ... | unknown: ...
```

## Common traps

- Walking the filesystem instead of the tracked file list.
- Counting `node_modules` or `vendor/` as project files.
- Reading a `.env` file "to understand configuration".
- Treating a lockfile as hand-editable source.
- Listing binaries instead of skipping them.
- Forgetting to record the bound, so the report looks complete when it is not.
- Running a generator or install script during "inventory".
