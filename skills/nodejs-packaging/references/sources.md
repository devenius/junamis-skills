# Packaging sources, version gates and evidence

## When to load this reference

Load this when a decision depends on the exact Node line, package-manager behavior or source date, or when you need the evidence record for a consumer verification. Do not cite a version gate below without checking the detected runtime.

## Version gates observed

These gates come from the Node.js v26.14.0 documentation and the release page, accessed 2026-12-07. The "added" versions are the versions Node documents; they are not a claim that every patch line behaves identically in a container or downstream distribution.

| Capability | Added | Later status | Packaging consequence |
|---|---|---|---|
| `exports` field | v12.7.0 for subpaths; main-entry sugar v12.11.0 | Recommended for current packages | Adding it encapsulates previously reachable paths. |
| Conditional exports | v13.2.0, v12.16.0 | Current | `import`/`require`/`node`/`default` branches; order matters. |
| Subpath patterns | v14.13.0, v12.20.0 | Current | `*` is string replacement, not a file-system glob. |
| `imports` field | v14.6.0, v12.19.0 | Current | Private `#` mappings; may target external packages. |
| Package self-reference | v13.1.0, v12.16.0 | Current | Requires `name` and `exports`; resolves only public paths. |
| `require(esm)` | v22.0.0, v20.17.0 | Unflagged v23.0.0/v22.12.0/v20.19.0; no longer experimental v25.4.0 | Only a fully synchronous ESM graph; top-level `await` fails. |
| `import.meta.dirname` / `filename` | v21.2.0, v20.11.0 | Non-experimental v24.0.0/v22.16.0 | Not available on Node 18; use `fileURLToPath` fallback. |
| `import.meta.main` | v24.2.0, v22.18.0 | Early development | Do not rely on it without checking the consumer line. |
| JSON import attributes | Stable v23.1.0/v22.12.0/v20.18.3/v18.20.5 | Current | `with { type: "json" }` is required; older behavior differs. |
| `--conditions` user conditions | v14.9.0, v12.19.0 | Current | Custom conditions must be enabled by the consumer. |

The current release page listed Node.js v26.14.0 "Lithium" as LTS, last updated 2026-11-30; v24 and v22 were also listed as LTS. v25, v23, v21, v20 and v18 were listed as EOL or otherwise unsupported for production. Verify the live release table before declaring a floor.

## Source register

| Source | Version or date | Used for |
|---|---|---|
| Node.js, *Modules: Packages* | v26.14.0 docs, accessed 2026-12-07 | `exports`, `imports`, conditions, target rules, dual-package link. |
| Node.js, *Modules: ECMAScript modules* | v26.14.0 docs, accessed 2026-12-07 | Resolution, `import.meta`, JSON attributes, CJS interop. |
| Node.js, *Modules: CommonJS modules* | v26.14.0 docs, accessed 2026-12-07 | `require(esm)`, sync-graph requirement, `ERR_REQUIRE_ASYNC_MODULE`. |
| Node.js, *Modules: `node:module` API* | v26.14.0 docs, accessed 2026-12-07 | `createRequire` and built-in export behavior. |
| Node.js, *Command-line options* | v26.14.0 docs, accessed 2026-12-07 | `--conditions` and related flags if user conditions are tested. |
| Node.js, *Releases* | Last updated 2026-11-30; accessed 2026-12-07 | Supported lines and LTS status. |
| npm CLI, *package.json* | CLI v11.21.3; last edited 2026-06-08; accessed 2026-12-07 | `files`, always-included files, manifest fields. |
| npm CLI, *npm pack* | CLI v11.21.3; last edited 2025-10-04; accessed 2026-12-07 | `--dry-run`, `--json`, tarball creation. |
| npm, *Generating provenance statements* | Accessed 2026-12-07 | `--provenance`, supported CI, limitations. |
| pnpm, *Workspaces* | Accessed 2026-12-07; local pnpm 12.26.0 | `workspace:` conversion and workspace publishing. |
| pnpm, *pnpm publish* | Accessed 2026-12-07; local pnpm 12.26.0 | Publish checks, `--dry-run`, access and tag behavior. |
| TypeScript, *Modules Reference* | Accessed 2026-12-07 | `exports` resolution and `types` condition. Use the project's compiler for evidence. |
| Semantic Versioning 2.0.0 | Accessed 2026-12-07 | Breaking-change vocabulary. |
| Node.js package examples | `main` branch, last push 2026-04-06; accessed 2026-12-07 | Official package-shipping patterns; examples are links, not copied content. |

## Evidence record

Copy this into the change or review note. Mark anything not run as unverified.

```text
Package and version:
Commit:
Package shape: ESM-only | dual | CJS + ESM wrapper | CJS-only
Node version(s) tested:
npm / pnpm / yarn version:
Lockfile state:
Pack command:
Packed files (from npm pack --dry-run or --json):
Clean fixture path:
Install command:
ESM root result:
CJS root result:
Public subpaths tested:
Blocked internal path result (expected ERR_PACKAGE_PATH_NOT_EXPORTED):
TypeScript compiler and config:
Type resolution result:
Consumer modes not tested:
Platforms or install layouts not tested:
Known breaking changes / migration:
```

## Commands used in this capability

The following commands were exercised in a throwaway fixture on 2026-12-07 with Node v26.14.0, npm 11.21.3 and pnpm 12.26.0. They are method examples, not a pass record for any project package.

```bash
node -v
npm pack --dry-run
npm pack --json > /tmp/pack.json
mkdir -p /tmp/pkg-consumer && cd /tmp/pkg-consumer
npm init -y
npm install /absolute/path/package-name-1.2.3.tgz --ignore-scripts
node --input-type=module -e "import * as m from 'package-name'; console.log(Object.keys(m))"
node -e "console.log(require('package-name'))"
node --input-type=module -e "import('package-name/schema').then(m => console.log(Object.keys(m)))"
node -e "try { require('package-name/src/internal.js') } catch (e) { console.log(e.code) }"
pnpm exec tsc -p consumer/tsconfig.json --noEmit
```

Observed in that fixture: the packed allowlist excluded `.env` and `src`, root and subpath ESM/CJS imports loaded the intended artifacts, and a blocked internal path produced `ERR_PACKAGE_PATH_NOT_EXPORTED`. Do not reuse these observations as evidence for a different package or Node line.

## Source-use rules

- Cite the documentation version you actually opened. "Latest" is not a version.
- Record the release line, not just the major version, when `require(esm)` or `import.meta` behavior decides the answer.
- Treat package-manager documentation as versioned: a flag or publish behavior can differ between major versions.
- Treat registry behavior as external evidence. A successful local pack does not prove a successful publish.
- Do not cite a blog, issue or external skill as authoritative when the Node or package-manager documentation answers the question.
