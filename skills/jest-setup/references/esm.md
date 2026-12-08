# Module systems: CJS and ESM in Jest

## The matrix

| Project | Test file | Loaded as |
|---|---|---|
| `"type"` absent / `commonjs` | `.js` | CJS |
| `"type": "module"` | `.js` | ESM |
| any | `.mjs` | ESM |
| any | `.cjs` | CJS |
| any | extension in `extensionsToTreatAsEsm` | ESM |

Jest also treats files with a transformer that emits ESM as ESM, and `require(esm)` is supported on Node 22.12+ (checked: Node 26.14.0); Jest's own ESM support remains experimental.

## Enabling ESM

From the Jest documentation, ESM is **experimental**:

1. Disable transforms (`transform: {}`) or configure a transformer to emit ESM.
2. Run Node with `--experimental-vm-modules`:
   ```
   NODE_OPTIONS=--experimental-vm-modules npx jest
   ```
3. Use `"type": "module"`, `.mjs`, or `extensionsToTreatAsEsm` for other extensions.
4. Import `jest` from `@jest/globals` (or use `import.meta.jest`).

## Consequences

- `jest.mock` hoisting does not apply to ESM. Use dynamic `import()` after `jest.mock`, or `jest.unstable_mockModule` with a factory.
- `require()` of an ESM file works on Node 22.12+, but throws `ERR_REQUIRE_ASYNC_MODULE` for graphs with top-level await.
- Package `exports` conditions (`import`, `require`, `module-sync`) determine what resolves; a package exposing only `import` cannot be `require`d.
- Jest diverges from Node in a few documented places (CJS/ESM execution ordering, `require.cache` writes ignored, import attribute warnings).

## Practical strategy

For most projects, keep tests CJS and transform ESM dependencies to CJS. This is simpler and better supported than full ESM mode. Enable ESM only when a dependency or the project `type` forces it, and document the Node flag in the run scripts so editors and CI agree.

## Diagnosing

```
SyntaxError: Cannot use import statement outside a module
```
→ a file with ESM syntax was loaded as CJS. Identify whether it is your source, a dependency, or the test file; then transform, change extension, or enable ESM accordingly.

```
The current testing environment is not configured to support act(...)
```
→ React/environment, not module system; see `react-testing`.

Never rewrite a dependency to avoid configuring the transform. Confirm the actual module format with `--showConfig` and the file's nearest `package.json`.
