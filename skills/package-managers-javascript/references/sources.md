# Sources and evidence

Opened on **2026-12-08**. Versions are the latest stable release reported at that time; the reader's installed version may differ and must be checked.

## Version record

| Tool | Version at check | Release date | URL |
|---|---|---|---|
| npm | 12.2.3 | 2026-11-11 | https://docs.npmjs.com/cli/v12/using-npm/changelog/ |
| pnpm | 12.26.0 | 2026-12-02 | https://github.com/pnpm/pnpm/releases |
| Yarn Berry | 4.19.0 | 2026-11-21 | https://github.com/yarnpkg/berry/releases |
| Yarn Classic | 1.22.22 | 2024-03-09 (frozen) | https://github.com/yarnpkg/yarn/releases |
| Bun | 1.4.5 | 2026-11-19 | https://github.com/oven-sh/bun/releases |
| Corepack | 0.37.0 | 2026-12-05 | https://github.com/nodejs/corepack/releases |
| Node.js | 26.14.0 (LTS) | 2026-11-30 | https://nodejs.org/en/about/previous-releases |
| node-semver | 7.8.x (bundled in npm) | — | https://github.com/npm/node-semver |

The authoring environment reported Node.js 26.14.0 and pnpm 12.26.0; pnpm 12.26.0 was the latest release on the check date.

## Primary sources

| Source | Used for | URL |
|---|---|---|
| npm docs (v12) | `package.json`, `npm ci`, `npm install`, `npm audit`, overrides | https://docs.npmjs.com/cli/v12/ |
| npm, *About semantic versioning* | caret/tilde and prerelease behavior | https://docs.npmjs.com/about-semantic-versioning |
| node-semver README | range grammar and expansion | https://github.com/npm/node-semver |
| pnpm docs | workspaces, overrides, `--frozen-lockfile`, filtering | https://pnpm.io/ |
| pnpm release notes | current version and behavior changes | https://github.com/pnpm/pnpm/releases |
| Yarn docs | Berry install modes, `resolutions`, `enableScripts` | https://yarnpkg.com/ |
| Yarn Berry releases | version history | https://github.com/yarnpkg/berry/releases |
| Bun docs | package manager, lockfile, `trustedDependencies` | https://bun.com/docs |
| Corepack README and changelog | `packageManager`, shims, distribution | https://github.com/nodejs/corepack |
| Node.js release schedule | Corepack no longer bundled from v25 | https://nodejs.org/en/about/previous-releases |

## Version caveats

- npm, pnpm and Yarn all change lockfile formats across majors. Read the `lockfileVersion` in the file.
- Yarn Classic and Berry share the `yarn.lock` name but not the format or most flags.
- Bun moved from the binary `bun.lockb` to text `bun.lock`; projects may still have the legacy file.
- Corepack is no longer bundled from Node.js 25, and remains marked experimental.
- Prerelease matching, peer handling and script defaults have changed in recent majors; verify against the installed version.
- npm 12 requires a current Node line; check `engines` before pinning.

## Verification record

```
date:
node -v:
manager and version:
command:
lockfile (name, hash):
result:
not checked:
```
