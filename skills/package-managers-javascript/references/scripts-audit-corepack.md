# Scripts, audit and Corepack

## Lifecycle scripts

npm defines lifecycle hooks around commands, including `preinstall`, `install`, `postinstall`, `prepare`, `prepack`, `postpack`, `prepublishOnly`, and `pre`/`post` around arbitrary scripts.

- `prepare` runs on local `npm install` and before packing/publishing; it is a common place for builds.
- `postinstall` of dependencies runs arbitrary code during install.
- `npm ci` respects scripts unless `--ignore-scripts` is passed.

### Controlling dependency scripts

| Manager | Mechanism |
|---|---|
| npm | `--ignore-scripts` (applies to everything), `.npmrc` `ignore-scripts=true` |
| pnpm | `onlyBuiltDependencies`, `ignoredBuiltDependencies`; `pnpm approve-builds` |
| Yarn Berry | `enableScripts`; 4.14+ blocks dependency scripts by default in new projects |
| Bun | `trustedDependencies` in `package.json` |

Guidance:

- Prefer approving specific packages over disabling all scripts, unless the project genuinely needs none.
- `--ignore-scripts` can break native builds or generated binaries; verify the app still runs.
- Review what a script does before approving it. A script that downloads a binary from a URL is a supply-chain decision.
- In CI, use the same policy as development so the install is reproducible.

## Running scripts

```bash
npm run <script>          # npm
pnpm run <script>         # pnpm (pnpm <script> also works)
yarn run <script>         # Yarn
bun run <script>          # Bun
npm exec -- <bin>         # run a binary (npx)
pnpm exec <bin>
yarn exec <bin>
bunx <bin>
```

Workspace-scoped runs: `npm run <script> -w <workspace>`, `pnpm --filter <pkg> run <script>`, `yarn workspace <name> <script>`, `bun run --filter <pkg> <script>`.

## Audit

```bash
npm audit                 # report
npm audit --omit=dev      # production only
npm audit fix             # apply compatible fixes (may rewrite lock)
npm audit signatures     # verify registry signatures/provenance where available
pnpm audit
yarn npm audit
bun audit
```

Notes:

- Audit reads the registry's advisory data for the resolved versions. It can be noisy or incomplete.
- Review the fix: `audit fix --force` can introduce breaking majors.
- Triage by exploitability and reachability, not only severity. A dev-only transitive advisory differs from a production one.
- Cross-check with OSV or the GitHub Advisory Database when the registry data is unclear.

## Corepack

Corepack is a shim that reads `packageManager` and runs the pinned Yarn/pnpm/npm version.

```bash
corepack --version
corepack enable            # install shims for yarn/pnpm
corepack install            # install the version from package.json
corepack install -g pnpm@12.26.0
corepack use pnpm@12.26.0   # update package.json and install
```

Distribution caveats:

- Corepack shipped with Node.js from 14.19/16.9 through Node.js 24.
- Node.js 25 and later do not bundle it. Install it from npm (`npm install -g corepack`) or use the manager's own installer.
- Corepack is marked experimental in Node.js documentation; behavior can change.
- `COREPACK_ENABLE_DOWNLOAD_PROMPT`, `COREPACK_HOME` and proxy settings are environment-level; verify in the installed version.
- When Corepack is unavailable, pin the manager with the platform installer or a committed release and document it.

## `packageManager` and `devEngines`

- `"packageManager": "pnpm@12.26.0+sha512..."` may include a hash; Corepack verifies it.
- `engines` is advisory unless the manager enforces it.
- `devEngines` (newer npm) can declare runtime and package-manager requirements and fail the install on mismatch. Confirm support in the installed npm.

## CI install commands

```bash
npm ci
pnpm install --frozen-lockfile
yarn install --immutable
bun install --frozen-lockfile
```

Add `--ignore-scripts` only when the build does not require them, or approve specific packages. Cache the download cache, keyed on the lockfile.
