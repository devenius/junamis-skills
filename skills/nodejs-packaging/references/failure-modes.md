# Node.js packaging failure modes

## When to load this reference

Load this when a consumer error, a tarball surprise, a type/runtime mismatch or a dual-package symptom needs diagnosis. Use the main skill for the normal workflow and the implementation reference for recipes.

## Diagnosis order

1. Capture the exact error code, specifier, importer path, package version and `node -v`.
2. Reproduce from a clean fixture with the packed tarball, not from the workspace.
3. Inspect the tarball file list and the `exports`/`imports` map.
4. Test the same specifier through every consumer mode in scope.
5. Only then change the manifest, build or dependency graph.

Do not "fix" a resolution error by adding a wildcard export, disabling a check or installing an undeclared dependency in the consumer.

## Resolution and export errors

| Error or symptom | Likely cause | Diagnosis | Safe fix |
|---|---|---|---|
| `ERR_MODULE_NOT_FOUND` for `./x` in ESM | Missing extension, directory import or wrong case | Run the same import with plain Node and inspect the importer | Add the exact `.js` extension or change the build; do not rely on a bundler's extension search. |
| `ERR_PACKAGE_PATH_NOT_EXPORTED` | Subpath not in `exports`, or blocked by `null` | Print the installed package's `exports` and the failing specifier | Add the intended explicit subpath/pattern; if removal is intentional, make it a major release with migration guidance. |
| `ERR_INVALID_PACKAGE_TARGET` | Target is absolute, escapes the package, uses `node_modules` or has invalid segments | Inspect the exact target string | Use a relative target beginning with `./` and keep it inside the package. |
| `ERR_INVALID_PACKAGE_CONFIG` | Mixed keys starting with `.` and not starting with `.`, or invalid condition shape | Validate the manifest | Make `exports` either all subpaths or all conditions at one level. |
| `ERR_UNSUPPORTED_DIR_IMPORT` | ESM imported a directory | Check the specifier | Point at an explicit file or add a public subpath export. |
| `Cannot find module 'pkg/package.json'` | `exports` encapsulates the manifest | Inspect `exports` | Export `./package.json` if consumers genuinely need it; otherwise migrate them off it. |
| Works in workspace, fails in fixture | Symlink or hoisting supplied a file/dependency | Compare the packed tree with the workspace tree | Fix `files`, build output or dependency declarations; retest the tarball. |
| Bundler works, Node fails | Bundler aliases, extension search or conditions differ | Run the specifier in plain Node | Fix the Node contract; treat bundler behavior as an additional mode, not proof. |

Useful commands:

```bash
node --input-type=module -e "import('pkg/subpath').then(console.log).catch(e => console.error(e.code, e.message))"
node -e "try { require('pkg/subpath') } catch (e) { console.error(e.code, e.message) }"
npm pack --dry-run
node -e "const p=require('./package.json'); console.log(JSON.stringify(p.exports, null, 2))"
```

## ESM and CommonJS interop

| Symptom | Cause | Safe recovery |
|---|---|---|
| `require() of ES Module ... not supported` / `ERR_REQUIRE_ESM` | CJS consumer on a line without working `require(esm)`, or an async graph | Provide a CJS artifact, use dynamic `import()` in the consumer, or make ESM-only an explicit major with `engines`. |
| `ERR_REQUIRE_ASYNC_MODULE` | Top-level `await` exists in the required ESM graph | Remove top-level `await` from the synchronous entry, move it behind an async function, or keep that graph import-only. |
| `__dirname is not defined` | ESM code uses CommonJS globals | Use `import.meta.dirname`/`filename` on supported lines; otherwise `fileURLToPath(new URL('.', import.meta.url))`. |
| `require is not defined` in ESM | ESM has no CommonJS `require` | Use `import`, dynamic `import()`, or `createRequire(import.meta.url)` for a genuine CJS dependency/addon. |
| Named import from CJS is `undefined` | Static named-export detection missed a dynamic export | Import the default and read the property, or change the CJS module to expose a statically detectable shape. |
| `instanceof` fails or cache diverges | ESM and CJS builds are separate copies | Prefer one implementation with a wrapper, externalize state, or document the isolation and test it. |
| Dynamic `import()` from CJS resolves later than expected | `import()` is asynchronous by design | Await it at a safe lifecycle point; do not assume it blocks like `require()`. |
| Addon fails to load from ESM | ESM does not support addon loading the same way as CJS | Use `createRequire()` or `process.dlopen` with a documented path. |

Check identity explicitly when dual packaging is claimed:

```js
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const cjs = require('pkg');
const esm = await import('pkg');
console.log(cjs === esm.default, cjs.SharedClass === esm.SharedClass);
```

A `false` result is expected only if the package deliberately ships separate implementations. It is a defect if the package promises one shared state.

## Type and runtime mismatch

| Symptom | Cause | Recovery |
|---|---|---|
| TypeScript resolves declarations but runtime path is missing | `types` target does not exist in the tarball, or points at source | Build declarations into the published tree; pack and inspect. |
| TypeScript picks the CJS declaration for an ESM consumer | `types` placed after `import`/`require`, or a single declaration set is wrong for both | Put `types` first in each branch or provide `./dist/index.d.mts` and `./dist/index.d.cts`; test with the consumer's `moduleResolution`. |
| `types` condition ignored by an older tool | The tool does not implement the condition | Keep a top-level `types` fallback or align with the project's supported toolchain; do not claim support you did not test. |
| Declaration imports use extensionless relative paths | The compiler emitted Node-incompatible specifiers | Fix declaration emit and module resolution in `typescript-configuration`; this skill verifies the consumer result. |
| Types expose internal paths | Public declaration references a non-exported module | Move the referenced type to a public entry or export the needed type path deliberately. |

Run the consumer compiler, not only the producer build:

```bash
pnpm exec tsc -p consumer/tsconfig.json --noEmit
```

Record the compiler version and the consumer `module`/`moduleResolution` settings. A producer `tsc --noEmit` can pass while the consumer resolves a different declaration file.

## Publish and tarball failures

| Symptom | Cause | Recovery |
|---|---|---|
| Built entry missing from tarball | `files` excludes `dist`, build did not run, or `prepack` failed silently | Add the output directory to `files`, run the build, inspect `npm pack --dry-run`, and install the tarball. |
| Source, tests or fixtures ship | No `files` allowlist, or `.npmignore` is stale | Use a `files` allowlist; include only built artifacts, README/LICENSE and intentional assets. |
| `.env`, token or private URL ships | Sensitive file was inside an included directory | Remove it, rotate any exposed credential, add a publishing check, and publish a fixed patch if already public. |
| Tarball includes a huge source map or coverage directory | Generated artifacts were never excluded | Decide whether maps are intentional; exclude coverage and test output. |
| `prepack` requires credentials or a dirty local state | The build is not reproducible in CI | Make the build deterministic and credential-free; keep publishing credentials in the release environment only. |
| Registry rejects a package that installed locally | Name/scope, access, provenance, 2FA or registry mismatch | Verify the registry, scope and auth policy; never disable 2FA or TLS to force it. |
| Published package cannot be installed | Registry propagation, missing tarball file, or lockfile resolution | Install by exact version in a clean consumer; inspect the registry artifact, not only the local pack. |

Always install the packed tarball in a clean fixture:

```bash
npm pack --json > /tmp/pack.json
mkdir -p /tmp/pkg-check && cd /tmp/pkg-check
npm init -y
npm install /absolute/path/package-name-1.2.3.tgz --ignore-scripts
```

## Dependency and engine failures

| Symptom | Cause | Recovery |
|---|---|---|
| Consumer gets a different package version than the producer | Lockfile, hoisting or duplicate dependency copies | Use `npm ls`/`pnpm why`; declare the intended range and test the consumer layout. |
| Package works only because a dependency is hoisted | Undeclared dependency or phantom import | Declare it in `dependencies` or remove the import. |
| Peer dependency warning or duplicate host | Peer range is too narrow, too wide, or the host is bundled | Align the peer range with supported hosts; do not bundle the host framework. |
| Optional peer crashes when absent | No runtime fallback | Guard the import, test absence, or make the peer required. |
| `Unsupported engine` on the minimum line | Package uses an API newer than `engines` claims, or claims a floor it never tested | Lower the API usage, raise the floor with a major release, and test the exact minimum. |
| Install scripts fail in CI | Native build, network fetch or missing toolchain | Provide a prebuilt artifact or document the build requirement; do not silently skip a required script. |

## Reporting blocked work

When a consumer mode cannot be tested, state:

- the exact mode, Node version and platform that were not exercised;
- the command that failed and its error code;
- what was tested instead, and why it is not equivalent;
- whether the package should be considered unverified for that mode;
- the smallest next step that would unblock it.

Never write "works for all consumers" from an ESM-only fixture, a workspace symlink or a dry run. Never claim a publish succeeded without registry evidence.

## Sources

- Node.js v26.14.0, *Modules: Packages*, *Modules: ECMAScript modules*, *Modules: CommonJS modules* and *Errors*, accessed 2026-12-07.
- npm CLI v11.21.3, *package.json* and *npm pack*, accessed 2026-12-07.
- TypeScript, *Modules Reference*, accessed 2026-12-07.
