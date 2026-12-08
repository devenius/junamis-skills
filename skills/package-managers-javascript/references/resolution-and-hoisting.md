# Resolution and hoisting

## Resolution steps

A JavaScript installer roughly does:

1. Read the root manifest and any workspace manifests.
2. For each range, ask the registry for candidate versions (or use the cache).
3. Satisfy peers, dev, optional and platform constraints.
4. Write a lockfile entry per resolved package with an integrity hash.
5. Link the resolved packages into the install layout.

The manager differs mainly in steps 3 and 5: how it handles peers and how it lays out the tree.

## Hoisting

- **npm:** installs a flat tree where possible; a package is placed at the highest level where it does not conflict. Multiple versions of a package are nested only when needed.
- **pnpm:** keeps packages in a global content-addressable store and creates a `node_modules` of symlinks into a virtual store. Only declared dependencies are visible, which exposes phantom dependencies.
- **Yarn Berry:** defaults to Plug'n'Play, mapping packages through `.pnp.cjs` with no `node_modules`. `nodeLinker: node-modules` opts into a flat tree; `nodeLinker: pnpm` emulates pnpm.
- **Bun:** installs a hoisted `node_modules` by default, backed by a global cache.

Hoisting is a compatibility feature, not a dependency declaration. If code imports something it does not declare, fix the declaration rather than widening hoisting.

### Escape hatches and their cost

- pnpm `shamefully-hoist=true` / `node-linker=hoisted`: restores npm-like flatness for tools that assume it. It hides phantom dependencies again.
- `public-hoist-pattern`: narrower hoisting for specific packages.
- Yarn `nodeLinker: node-modules`: needed by some native tooling, loses PnP's strictness.
- Use the narrowest setting that unblocks the tool, and record why.

## Peer dependencies

A peer dependency is a contract with the host package.

- npm 7+ installs peers automatically and reports conflicts as `ERESOLVE`.
- pnpm is stricter about unmet peers and reports them by default.
- Yarn Berry uses `packageExtensions` and peer warnings rather than silently installing incompatible peers.
- Bun resolves peers its own way.

`peerDependenciesMeta.optional` means the peer may be absent. Do not mark a peer optional to silence a conflict; that moves the failure to runtime.

### ERESOLVE triage

1. Read the whole conflict: who wants which range.
2. Prefer upgrading the plugin or the host.
3. If a third-party plugin lags, scope an override or use `--legacy-peer-deps` only for that command, with a tracked issue.
4. Never commit `--force` as the default install.

## Overrides and resolutions

| Manager | Field | Scope example |
|---|---|---|
| npm | `overrides` | `"react": "19.2.0"` or `"plugin": { "react": "19.2.0" }` |
| pnpm | `pnpm.overrides` | `"lodash@<4.17.21": "4.17.21"` |
| Yarn | `resolutions` | `"**/lodash": "4.17.21"` |
| Bun | `overrides` | similar to npm |

Guidelines:

- Scope to the dependent and range when possible; a global override can break unrelated packages.
- Record why, and the upstream issue that will let you remove it.
- Re-run the graph and tests after applying it.
- Overrides do not change what a package declares; they change what is installed.

## Deduplication

```bash
npm dedupe
pnpm dedupe
yarn dedupe        # Berry
bun pm ls          # inspect first
```

Dedupe only collapses versions that satisfy every range. If a singleton still duplicates, an override is the explicit fix.

## Platform and optional packages

Packages can declare `os`, `cpu` and `libc`; installers skip non-matching optional packages. This is why a lockfile may contain many platform variants but only one is installed. Committing one platform's `node_modules` (or a cache of it) breaks other platforms. Lock the manifest and let each platform install its variant.
