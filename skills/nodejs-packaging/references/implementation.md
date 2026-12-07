# Node.js packaging implementation

## When to load this reference

Load this when you have chosen this skill and need the detailed package-shape decision tree, complete `exports`/`imports` recipes, interop patterns, dependency-placement rules or a reproducible consumer fixture. The main `SKILL.md` remains sufficient for a small subpath repair or a tarball check.

## 1. Contract inventory

Record the manifest and the consumer contract before editing. Node reads these `package.json` fields:

| Field | Node behavior | Packaging consequence |
|---|---|---|
| `name` | Package identity and self-reference root | Renaming is breaking for every consumer and for self-imports. |
| `version` | Registry and dependency resolution | Follow the project's semver policy; never reuse a published version. |
| `type` | Selects ESM or CommonJS for `.js` files | Set it explicitly; absence leaves `.js` ambiguous and syntax-detected. |
| `main` | Legacy main entry when `exports` is absent | Keep aligned as a fallback; `exports` wins when present. |
| `exports` | Public entry points, conditions and encapsulation | Every public path must be listed; adding it can break deep imports. |
| `imports` | Private `#` mappings for code inside the package | Not a public API and not a substitute for declared dependencies. |
| `private` | Prevents accidental registry publication | Does not affect module resolution. |

Other fields are read by npm, pnpm, bundlers, TypeScript or the ecosystem rather than by Node's resolver: `module`, `types`, `files`, `engines`, `packageManager`, `sideEffects`, `bin`, `os`, `cpu`, `publishConfig`, `peerDependenciesMeta`. Treat them as part of the package contract even when Node ignores them.

Inspect the actual tree:

```bash
node -v
npm -v          # or pnpm -v / yarn -v
cat package.json
find . -maxdepth 3 -type f -not -path './node_modules/*' | sort
```

Do not infer the published tree from the repository tree. The build output, `files` allowlist and `.npmignore` determine it.

## 2. Package-shape decision tree

Start from the consumer audit, not from a preferred format.

1. **List every consumer mode and Node line.** ESM `import`, CJS `require`, dynamic `import()`, bundler, test runner, workspace sibling, CLI and worker each count.
2. **If every consumer is ESM or a bundler, and the supported Node floor accepts the package's graph:** choose ESM-only. Use `"type": "module"` and an explicit `exports` map. This is the smallest surface and avoids dual-package identity problems.
3. **If a CJS consumer exists on a Node line with `require(esm)`:** ESM-only can still work, but only while the required graph is fully synchronous. A top-level `await` anywhere in that graph makes `require()` fail with `ERR_REQUIRE_ASYNC_MODULE`. Test with the real CJS consumer, not just a dynamic `import()`.
4. **If a CJS consumer exists on an older line, or the required graph is asynchronous:** choose one of these:
   - a CJS implementation with an ESM wrapper (best for stateful identity);
   - a dual build with separate ESM and CJS artifacts (simplest for stateless libraries, but creates the dual-package hazard);
   - a CJS-only package with a documented ESM limitation (smallest build, weakest ecosystem fit).
5. **If the library owns singletons, caches, class identity or event subscriptions:** prefer one implementation. A dual build loads two module instances, so `instanceof`, shared maps and listener registries can diverge. If a dual build is unavoidable, isolate state in an external store or document that the two graphs are separate.
6. **If the consumer is a browser bundler only:** the bundler skill owns its conditions and chunking. This skill can still provide the Node conditions, but do not claim browser behavior from a Node test.

Version gates to check before promising a shape:

- `require(esm)` was added in v22.0.0 and v20.17.0, unflagged in v23.0.0/v22.12.0/v20.19.0, and is no longer experimental in v25.4.0. Older lines need a CJS artifact or dynamic `import()`.
- `import.meta.dirname` and `import.meta.filename` were added in v21.2.0 and v20.11.0 and became non-experimental in v24.0.0/v22.16.0. Node 18 does not provide them.
- Import attributes for JSON (`with { type: "json" }`) are stable in current lines but were experimental in older ones. Verify the consumer's line.
- `module-sync` is a current Node condition for synchronous ESM usable from both `import` and `require`; do not assume it exists on an older line.

## 3. `exports` recipes

### ESM-only, root plus public subpaths

```json
{
  "name": "@scope/pkg",
  "version": "1.0.0",
  "type": "module",
  "main": "./dist/index.js",
  "types": "./dist/index.d.ts",
  "exports": {
    ".": {
      "types": "./dist/index.d.ts",
      "default": "./dist/index.js"
    },
    "./schema": {
      "types": "./dist/schema.d.ts",
      "default": "./dist/schema.js"
    },
    "./package.json": "./package.json"
  },
  "files": ["dist", "README.md", "LICENSE"],
  "engines": { "node": ">=20.19" }
}
```

`default` is the only condition needed when there is one runtime artifact. `types` is for TypeScript; Node ignores it and continues to `default`.

### Dual build with per-branch declarations

```json
{
  "type": "module",
  "main": "./dist/index.cjs",
  "types": "./dist/index.d.ts",
  "exports": {
    ".": {
      "import": {
        "types": "./dist/index.d.mts",
        "default": "./dist/index.js"
      },
      "require": {
        "types": "./dist/index.d.cts",
        "default": "./dist/index.cjs"
      },
      "default": "./dist/index.js"
    }
  }
}
```

Put `types` first inside each branch. If both formats share one declaration set, a single top-level `types` condition before `import`/`require` is simpler, but verify it with the consumer's TypeScript mode. The exact declaration extensions depend on the compiler configuration; coordinate with `typescript-configuration`.

### CommonJS implementation with an ESM wrapper

```json
{
  "type": "commonjs",
  "main": "./dist/index.cjs",
  "exports": {
    ".": {
      "types": "./dist/index.d.ts",
      "import": "./dist/index.mjs",
      "require": "./dist/index.cjs",
      "default": "./dist/index.cjs"
    }
  }
}
```

`dist/index.mjs` re-exports the same objects:

```js
import cjs from './index.cjs';

export const createClient = cjs.createClient;
export const version = cjs.version;
export default cjs;
```

The ESM wrapper must explicitly re-export every public binding. It preserves identity because both graphs reach the same CommonJS module instance. This pattern cannot expose an ESM-only dependency synchronously to CJS; use a CJS-compatible dependency or accept that the wrapper is ESM-only.

### Private `imports`

```json
{
  "imports": {
    "#internal/*": "./dist/internal/*.js",
    "#dep": {
      "node": "dep-node-native",
      "default": "./dist/dep-polyfill.js"
    }
  }
}
```

Keys must start with `#`. `imports` may map to external packages; `exports` targets must resolve inside the package. They are not public API and are not a place to hide an undeclared dependency.

### Rules that decide whether the map works

- Keys and condition order are semantic. Node matches the first applicable condition; put the most specific branch first and `default` last.
- Targets must be relative URLs starting with `./`. Absolute paths, `file:` URLs, `../` traversal and `node_modules` segments in targets are invalid.
- `null` blocks a path. A pattern plus a `null` exclusion is a useful way to expose a directory while hiding internals.
- `./features/*` is a string replacement, not a glob with extension awareness. If the key ends in `*.js`, the value should also end in `*.js` when only JavaScript is intended.
- A target array is a fallback list for invalid or non-matching targets, not a missing-file fallback. Node uses the first valid target even if the file does not exist.
- `exports` encapsulates the package. `require('pkg/package.json')` fails unless `./package.json` is exported.
- Self-reference works only through `name` plus `exports`. Internal code can accidentally depend on a path that consumers cannot reach.
- `main` is a fallback for tools that do not understand `exports`. It does not override `exports`.

## 4. ESM and CommonJS interop patterns

| Need | ESM | CommonJS |
|---|---|---|
| Directory of current module | `import.meta.dirname` (supported lines) | `__dirname` |
| Current file | `import.meta.filename` (supported lines) | `__filename` |
| URL form | `import.meta.url` | `pathToFileURL(__filename)` |
| Require a CJS dependency | `createRequire(import.meta.url)` | `require()` |
| Resolve a specifier | `import.meta.resolve()` or `createRequire().resolve()` | `require.resolve()` |
| Detect entry point | `import.meta.main` where supported | `require.main === module` |
| Load ESM from CJS | dynamic `import()` or synchronous `require(esm)` where supported | same |
| Load CJS from ESM | `import` or `createRequire()` | native |

```js
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const addon = require('./native/addon.node');
const here = import.meta.dirname ?? fileURLToPath(new URL('.', import.meta.url));
```

Important details:

- ESM relative imports need a file extension and cannot import a directory index.
- `require(esm)` returns the module namespace and only works for a fully synchronous graph. `ERR_REQUIRE_ASYNC_MODULE` means top-level `await` is in the graph.
- CJS named exports are detected by static analysis and can be incomplete for dynamic `module.exports`. Use a default import when unsure.
- `module.exports` can be exported under the literal name `"module.exports"` from ESM to control what `require()` returns, but named exports are then lost to CJS consumers. Use this deliberately.
- `__esModule` is an ecosystem convention added to `require(esm)` namespaces; do not make application code depend on it.
- `NODE_PATH` is not used by the ESM resolver. Use explicit dependencies or symlinks where the platform requires them.

## 5. Dependency placement and resolution

| Field | Use for | Check |
|---|---|---|
| `dependencies` | Packages imported at runtime by the published artifact | Present in a production install. |
| `devDependencies` | Build, test, lint and type-check tools | Not required by consumers. |
| `peerDependencies` | Host framework or runtime the consumer must provide | Range is compatible with supported hosts. |
| `peerDependenciesMeta.optional` | Peer that may genuinely be absent | Code has a tested fallback. |
| `optionalDependencies` | Platform-specific or best-effort runtime dependency | Absence is handled without crashing. |

Diagnose the graph from the consumer install:

```bash
npm ls <package>
npm explain <package>
pnpm why <package>
pnpm list --depth 2
```

Check for duplicate copies, undeclared phantom dependencies, a workspace symlink that masks a missing published dependency, and a lockfile that differs from the deployment install. Libraries should not publish a lockfile as runtime policy; applications should commit the lockfile their deployment uses.

Resolution differs by loader:

- ESM requires exact file extensions for relative/absolute URLs, does not search extensions, rejects directory imports and supports `file:`/`data:` URLs.
- CJS adds `.js`, `.json`, `.node`, resolves directories through `index` and walks `node_modules`.
- Both support `node:` built-ins and package self-reference. Built-ins should be imported with the `node:` prefix to avoid shadowing.
- A bundler may implement its own conditions, aliases and extension resolution. A bundler success is not evidence that plain Node resolves the package.

For workspaces, pnpm replaces `workspace:` ranges during `pnpm pack`/`pnpm publish`. Test the packed artifact because the workspace graph and the published dependency graph are not the same.

## 6. Publish shape

`files` is an allowlist. `package.json`, README, LICENSE and files referenced by `main`/`bin` are included even when absent from the array. Root `.npmignore` does not override `files`; use it only for deliberate exclusions inside included directories.

```bash
npm pack --dry-run
npm pack --json > /tmp/pack.json
```

Review every path. A healthy library tarball usually contains built JavaScript, declarations, README/LICENSE and `package.json`; it normally should not contain `src`, tests, fixtures, coverage, `.env`, editor files, CI configuration or credentials. Source maps are a deliberate choice: they can expose source and must not contain secrets.

`prepack` and `prepare` can build or mutate the artifact. Confirm they are deterministic, do not require interactive credentials and do not run in an untrusted consumer environment. Do not rely on a local `dist` that is absent from a clean checkout.

For public packages, provenance can attest the build origin when the registry and supported CI are in use. It does not prove the code is safe. For private packages, use a scoped registry and least-privilege tokens.

## 7. Consumer fixture procedure

Create a fixture outside the workspace so that symlinks, hoisting and local `dist` cannot mask a defect.

```bash
set -eu
PKG_DIR=/absolute/path/to/package
FIXTURE=/tmp/pkg-consumer
rm -rf "$FIXTURE"
mkdir -p "$FIXTURE"
cd "$PKG_DIR"
npm pack --json > /tmp/pack.json
TARBALL=$(node -e "const p=require('/tmp/pack.json'); process.stdout.write(p[0].filename)")
cd "$FIXTURE"
npm init -y
npm install "$PKG_DIR/$TARBALL" --ignore-scripts
node --input-type=module -e "import * as m from 'package-name'; console.log(Object.keys(m))"
node -e "console.log(require('package-name'))"
```

Replace `package-name` with the manifest name. Add each public subpath and the blocked-path assertion:

```bash
node --input-type=module -e "import('package-name/schema').then(m => console.log(Object.keys(m)))"
node -e "try { require('package-name/src/internal.js') } catch (e) { console.log(e.code) }"
```

Type resolution belongs to the consumer fixture, not the producer build:

```bash
pnpm exec tsc -p consumer/tsconfig.json --noEmit
```

Use `module` and `moduleResolution` values that match the consumer (commonly `NodeNext` for Node ESM). If the project uses a bundler, add a bundler check separately and keep the Node check.

Test matrix to record:

| Mode | Specifier | Expected |
|---|---|---|
| ESM import | package root | named/default exports available |
| ESM import | each public subpath | subpath exports available |
| CJS require | package root | root loads without `ERR_REQUIRE_ESM` or async error |
| CJS require | each public subpath | subpath loads |
| Blocked path | an internal path | `ERR_PACKAGE_PATH_NOT_EXPORTED` |
| Types | root and subpaths | consumer `tsc` succeeds with the intended declarations |
| Floor | minimum declared Node | same results, or declared unsupported |
| Pack | tarball | only intended files |

## 8. Compatibility classification

| Change | Typical class | Note |
|---|---|---|
| Add a new subpath or new named export | minor | Only if it does not change existing resolution. |
| Fix internals without changing the public shape | patch | Re-test the packed artifact. |
| Remove or rename a public subpath | major | Preserve a deprecation path when consumers need time. |
| Change a condition target or module format | major | Consumers can receive a different graph. |
| Raise `engines.node` or a peer range | major | State the tested floor and migration. |
| Change a default/named export shape | major | Even if the old name remains, identity and call shape may differ. |
| Add `exports` to a package that had none | potentially major | Every previously reachable path must be exported or intentionally removed. |

Do not use a patch release to hide a resolution change. Deprecate old paths, document the replacement and keep the previous version installable for rollback.

## Sources

- Node.js v26.14.0, *Modules: Packages* and *Modules: ECMAScript modules*, accessed 2026-12-07.
- npm CLI v11.21.3, *package.json* and *npm pack*, accessed 2026-12-07.
- pnpm, *Workspaces* and *pnpm publish*, accessed 2026-12-07.
- TypeScript, *Modules Reference*, accessed 2026-12-07; use the project's compiler for verification.
