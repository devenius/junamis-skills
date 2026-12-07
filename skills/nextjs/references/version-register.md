# Next.js version register

## When to load this reference

Load when a recommendation depends on the installed Next.js major, when writing a minimum-version statement, or when a project mixes advice from several eras. Every row gives the behavior, the discovery step and the fallback; none of it is safe to apply from memory.

## How to use this register

1. **Discover first.** Read the installed `next` and `react` versions from the lockfile and running package, not a global install.
2. **Name the range.** Write "Next 16+" or "Next 15–16"; never "current Next.js". If the major is unknown where advice differs, report blocked.
3. **State the fallback.** Say which API or file convention replaces the newer one on the project's version.
4. **Re-check the page.** Record the page date in `sources.md` when the claim matters.

```bash
node -p "require('next/package.json').version"
node -p "require('react/package.json').version"
node -p "require('react-dom/package.json').version"
pnpm why next react react-dom        # or npm/yarn equivalent
ls app pages src/app src/pages 2>/dev/null
ls middleware.ts proxy.ts src/middleware.ts src/proxy.ts 2>/dev/null
```

## Version ranges at a glance

| Range | Router and runtime | Caching and data | Build and tooling |
|---|---|---|---|
| 13.x | App Router stable from 13.4; Pages Router; Actions experimental | `fetch` and Route `GET` cached; sync request APIs | Webpack; Turbopack experimental |
| 14.x | Both routers; Actions stable from 14.0 | `fetch` cached; sync request APIs | Webpack; Turbopack dev experimental |
| 15.x | Both routers; async request APIs with sync compatibility | `fetch`/`GET` uncached; router cache defaults changed | React 19; Turbopack dev stable; `next lint` present |
| 16.x | Both routers; async only; `proxy` | `cacheComponents`; stable `cacheLife`/`cacheTag`; `revalidateTag` profile | Turbopack default; React 19.2; no `next lint` |

## Register

| Area | Version behavior | Discovery | Fallback for older versions |
|---|---|---|---|
| Runtime requirements | Next 16 requires Node.js 20.9+, TypeScript 5.1+, Chrome/Edge/Firefox 111+ and Safari 16.4+. | `node -v`, `pnpm exec tsc -v`, browserslist. | Check the target version's own requirements; do not assume 16's floor. |
| Turbopack | Stable and default for `next dev` and `next build` in 16. A custom webpack config makes the default build fail; `--webpack` opts out. `turbopack` is top-level; `experimental.turbopack` is out of experimental. | `next.config.*`, build command, presence of `webpack` config. | 15: Turbopack dev stable, build opt-in. 13–14: webpack default, Turbopack experimental. |
| Async request APIs | In 16, `cookies()`, `headers()`, `draftMode()`, `params` and `searchParams` are Promises; synchronous access is removed. | Search for `await cookies()`, `await params`, and direct property access; run type-check. | 15: async preferred, sync access temporarily allowed with warnings. 13–14: synchronous. |
| Typegen helpers | `PageProps`, `LayoutProps` and `RouteContext` come from `next typegen`, introduced in 15.5. | `next typegen` in scripts; generated types in `.next/types`. | Older projects type params and search params manually against the installed major. |
| Proxy rename | In 16, `middleware` is deprecated and renamed `proxy`; the exported function is `proxy`. `proxy` runs on the Node.js runtime only and cannot be configured to edge. Edge middleware requires keeping `middleware`. Flags such as `skipMiddlewareUrlNormalize` become `skipProxyUrlNormalize`. | Root file name, exported function name, `runtime` config, config flags. | 13–15: `middleware.ts` with `middleware` export; edge runtime configurable. |
| Cache API stability | `cacheLife` and `cacheTag` are stable in 16 (no `unstable_` prefix). `revalidateTag(tag, profile)` requires a cacheLife profile; the one-argument form is deprecated. `updateTag(tag)` is a Server Actions-only read-your-writes API. `refresh()` refreshes the client router from a Server Action. | Imports, call signatures, action context. | 15: `unstable_cacheLife`/`unstable_cacheTag` variants and one-argument `revalidateTag`. 13–14: no Cache Components API. |
| Cache Components | `cacheComponents: true` replaces the experimental PPR, `dynamicIO` and `useCache` flags in 16. It can surface uncached-data build errors; it is not a rename-only change. | `next.config.*`, `use cache` directives, build errors about uncached data. | 15: separate experimental flags. 13–14: no equivalent. |
| React and compiler | App Router uses React Canary; Next 16 ships React 19.2 features. React Compiler support is stable behind `reactCompiler: true`, not enabled by default. | `react` version, `next.config.*`, `babel-plugin-react-compiler` presence. | React 18 for older Next majors; compiler requires its own setup. |
| `next/image` | 16: local images with query strings need `images.localPatterns.search`; `minimumCacheTTL` default is 4 hours; `imageSizes` no longer includes 16; `qualities` defaults to `[75]`; local IP optimization is blocked unless `dangerouslyAllowLocalIP`; `maximumRedirects` defaults to 3; `next/legacy/image` and `images.domains` are deprecated. | `next.config.*` image block and image imports. | Re-check defaults for the installed major; do not carry 16 values backward. |
| Linting | `next lint` is removed in 16; lint with ESLint or Biome directly. `eslint-config-next@16` requires ESLint 9+ (`16.4.0+` supports ESLint 10); flat config is the default. | `package.json` scripts, ESLint config format, installed ESLint major. | 15 and earlier: `next lint` may still exist; keep the project's current runner. |
| Runtime config | `serverRuntimeConfig` and `publicRuntimeConfig` are removed in 16. Read `process.env` on the server; use `NEXT_PUBLIC_` for client values. Use `connection()` before reading `process.env` when the value must be read at request time. | `next.config.*`, `getConfig` imports, env usage. | 15 and earlier: runtime config exists but is still not a secret store for the client. |
| Parallel routes | Every parallel-route slot requires an explicit `default.js`; builds fail without it in 16. | Route folder contents, `@slot` directories. | 13–15: verify; a missing default can produce a 404 or blank slot on direct load. |
| Removed APIs and output | AMP support, `unstable_rootParams` and several `devIndicators` options are removed in 16; use `next/root-params` where relevant. `next build` no longer reports `size` or `First Load JS`. | Config keys, imports and build log. | Check the installed major's upgrade guide; do not compare bundle metrics across versions. |
| Default caching | From 15, `fetch` is not cached by default and Route Handler `GET` is not cached by default; client router cache defaults changed. | Version, fetch options, route segment config, observed response headers. | 13–14: `fetch` and `GET` are cached by default; a 16 answer is wrong there. |

## Minimum-version statement patterns

| Claim | Correct phrasing |
|---|---|
| Proxy file | "Use `proxy.ts` with a `proxy` export on Next 16+. On 15 and earlier use `middleware.ts`; edge middleware still requires `middleware`." |
| Request APIs | "In Next 16, `await params` and `await cookies()` are required; Next 15 allowed synchronous access with warnings; Next 13–14 were synchronous." |
| Cache tags | "In Next 16, `revalidateTag` takes a cacheLife profile. On 15, use the profile form if available; on 13–14, use the version's `revalidateTag(tag)`." |
| Cache Components | "`cacheComponents: true` is a Next 16 model, not a flag rename. On 15, use the separate experimental flags and expect different build errors." |

## What not to claim

- Do not call an experimental or canary feature stable because a documentation page shows it.
- Do not present Next 16 defaults as universal; several are reversals of 13–14 behavior.
- Do not infer the version from a docs URL, tutorial or `package.json`; confirm the lockfile.
- A local build does not prove the target; runtime and cache behavior differ.

## Sources

- Next.js documentation, "Upgrading: Version 16", page last updated 2026-12-04. https://nextjs.org/docs/app/guides/upgrading/version-16 — accessed 2026-12-07.
- Next.js documentation, "Caching", page last updated 2026-12-03. https://nextjs.org/docs/app/getting-started/caching — accessed 2026-12-07.
- Next.js documentation, "Turbopack", https://nextjs.org/docs/app/api-reference/config/next-config-js/turbopack — accessed 2026-12-07.
- Next.js documentation, "cacheComponents", https://nextjs.org/docs/app/api-reference/config/next-config-js/cacheComponents — accessed 2026-12-07.
- Next.js documentation, "revalidateTag", https://nextjs.org/docs/app/api-reference/functions/revalidateTag — accessed 2026-12-07.
- Next.js documentation, "Image component", https://nextjs.org/docs/app/api-reference/components/image — accessed 2026-12-07.
- Next.js documentation, "connection", https://nextjs.org/docs/app/api-reference/functions/connection — accessed 2026-12-07.
- Next.js documentation, "Self-Hosting", page last updated 2026-12-03. https://nextjs.org/docs/app/guides/self-hosting — accessed 2026-12-07.
