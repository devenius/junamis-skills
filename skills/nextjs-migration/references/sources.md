# Next.js migration sources

## When to load this reference

Load when a migration claim depends on a Next.js or React version, when writing the change register, or when a reviewer asks which upgrade guide supports a step. Read the installed versions first; a source proves what the framework documents, not what the project runs.

## 1. Primary sources

| Source | Supports | Date |
|---|---|---|
| [How to upgrade to version 16](https://nextjs.org/docs/app/guides/upgrading/version-16) | Async Request APIs, proxy rename, caching APIs, Turbopack, lint removal, runtime config, image defaults, parallel routes, removals, requirements | Page last updated 2026-12-04; accessed 2026-12-07 |
| [How to upgrade to version 15](https://nextjs.org/docs/app/guides/upgrading/version-15) | Async APIs with temporary sync access, fetch and Route Handler cache defaults, client router cache, `@next/font`, React 19 | Page last updated 2026-10-15; accessed 2026-12-07 |
| [Codemods](https://nextjs.org/docs/app/guides/upgrading/codemods) | Upgrade command, transform list, dry-run and print flags, transform scope | Page last updated 2026-10-02; accessed 2026-12-07 |
| [Migrating from `pages` to `app`](https://nextjs.org/docs/app/guides/migrating/app-router-migration) | Incremental adoption, `_app`/`_document`, metadata, routing hooks, data fetching, API routes, coexistence | Page last updated 2026-10-20; accessed 2026-12-07 |
| [Caching](https://nextjs.org/docs/app/getting-started/caching) | Cache Components model, cached and dynamic rendering, revalidation | Page last updated 2026-12-03; accessed 2026-12-07 |
| [Self-hosting](https://nextjs.org/docs/app/guides/self-hosting) | Multi-server deployment, version skew, ISR cache, streaming, reverse proxy | Page last updated 2026-12-03; accessed 2026-12-07 |
| [Upgrading guide index](https://nextjs.org/docs/app/guides/upgrading) | Entry point to every version guide | Accessed 2026-12-07 |
| [React 19 Upgrade Guide](https://react.dev/blog/2024/04/25/react-19-upgrade-guide) | React 19 changes, `useActionState`, types and codemods | Published 2024-04-25; accessed 2026-12-07 |

## 2. Version statements used in this skill

- Next.js 16 requires Node.js 20.9+, TypeScript 5.1+, Chrome/Edge/Firefox 111+ and Safari 16.4+.
- Turbopack is stable and the default build tool in Next.js 16. A custom webpack config makes the default build fail; `--webpack` opts out.
- In Next.js 16, `cookies()`, `headers()`, `draftMode()`, `params` and `searchParams` are Promise-based, and synchronous access is removed. Next.js 15 introduced the async form with temporary synchronous compatibility.
- `middleware` is deprecated and renamed `proxy` in Next.js 16. `proxy` runs on Node.js only; edge middleware must keep `middleware`.
- `revalidateTag` requires a cacheLife profile in Next.js 16. `updateTag` is Server-Action-only; `refresh` refreshes the client router; `cacheLife` and `cacheTag` lost the `unstable_` prefix.
- `cacheComponents: true` replaces PPR, `dynamicIO` and `useCache` flags in Next.js 16. It is not a rename-only change.
- `next lint` is removed in Next.js 16; `next build` no longer lints. `serverRuntimeConfig` and `publicRuntimeConfig` are removed.
- Next.js 16 changed image defaults: local query strings need `images.localPatterns.search`, `minimumCacheTTL` defaults to 4 hours, `imageSizes` drops 16, `qualities` defaults to `[75]`, local IP optimization is blocked, and `maximumRedirects` defaults to 3.
- Next.js 16 requires an explicit `default.js` for every parallel-route slot.
- Next.js 15 stopped caching `fetch` and Route Handler `GET` by default, and changed the client router cache.
- React 19 is the minimum for Next.js 15. React Compiler support is stable behind `reactCompiler: true` in Next.js 16 but is not enabled by default.

These are documentation facts, not claims about the installed project.

## 3. Claim-to-source map

| Claim | Source | Guard |
|---|---|---|
| Read every crossed major's guide | Version 16 and 15 guides | The installed major decides which rows apply |
| Async request APIs are a removal, not a single fact | Version 15 and 16 guides | 15 has a compatibility period; 16 does not |
| Keep `middleware` when edge is required | Version 16 guide, `middleware` to `proxy` | Check the runtime before renaming |
| Turbopack may require `--webpack` | Version 16 guide, Turbopack section | Check for custom webpack config, including plugin-injected config |
| Cache defaults differ by major | Version 15 guide and caching guide | Do not apply the 16 model to 13/14 |
| Codemods are mechanical | Codemods guide | Every transform is reviewed and verified |
| App and Pages can coexist | Router migration guide | Cross-router navigation is a hard navigation |
| Version skew affects cutover | Self-hosting guide | Plan for overlapping builds and caches |

## 4. How to use sources

1. Read the exact installed and target versions from the lockfile.
2. Open the guide for each crossed major; do not substitute a summary or a memory of the API.
3. Record the minimum version, detection step and fallback in the change register.
4. Prefer the project's observed behaviour over a documentation example when the two disagree, and report both.
5. Do not cite a benchmark, build-time improvement or error-rate number that the project has not measured.
6. Date every source check. Upgrade guides change between minor releases.

## 5. What this skill does not source

- Target route design: use `nextjs-architecture`.
- Cache architecture beyond migration parity: use `nextjs-caching`.
- Deployment execution and hosting mechanics: use `nextjs-deployment` and `devops-deployment`.
- Rollback incident procedure: use `reliability-rollback`.
- Regression-suite design: use `nextjs-testing` and the testing capabilities.

## 6. Maintenance note

Re-read the version guides when Next.js, React, Node.js or the hosting runtime changes major, and whenever the project upgrades. Update the change register before the code, and keep the date of each check. Do not silently refresh a claim from memory.

## Sources

- Next.js, *How to upgrade to version 16* (page last updated 2026-12-04), *How to upgrade to version 15* (page last updated 2026-10-15), *Codemods* (page last updated 2026-10-02), *Migrating from `pages` to `app`* (page last updated 2026-10-20), *Caching* (page last updated 2026-12-03) and *Self-hosting* (page last updated 2026-12-03), accessed 2026-12-07: https://nextjs.org/docs/app/guides/upgrading/version-16 and https://nextjs.org/docs/app/guides/upgrading/version-15 and https://nextjs.org/docs/app/guides/upgrading/codemods and https://nextjs.org/docs/app/guides/migrating/app-router-migration and https://nextjs.org/docs/app/getting-started/caching and https://nextjs.org/docs/app/guides/self-hosting
- Next.js, *Upgrading* guide index, accessed 2026-12-07: https://nextjs.org/docs/app/guides/upgrading
- React, *React 19 Upgrade Guide* (published 2024-04-25), accessed 2026-12-07: https://react.dev/blog/2024/04/25/react-19-upgrade-guide
