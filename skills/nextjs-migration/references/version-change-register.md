# Next.js version change register

## When to load this reference

Load when planning an upgrade across one or more Next.js majors, when a behaviour changed after a dependency bump, or when writing the detection and rollback column for the migration plan. Every entry names the minimum version, how to detect it, the impact, and the fallback. Never apply a later version's API to an earlier install.

## 1. Build the register

For each crossed major, read the official guide and codemod list. Add every change that touches the app, with an owner, a detection command or manual check, and a fallback chosen before the upgrade starts. Record the rollback boundary: can the previous build run against new data, sessions and assets? A change with no detection is a rumour; a change with no fallback is a stop condition.

## 2. Next.js 16 register

| Change | Minimum version | Detection | Impact | Fallback / rollback |
|---|---|---|---|---|
| Async Request APIs fully async; sync access removed | 16 (async introduced in 15 with temporary sync access) | Grep `cookies()`, `headers()`, `draftMode()`, `params`, `searchParams` for missing `await`; run `next typegen`; check `UnsafeUnwrapped*` casts | Runtime errors and type failures on every request-dependent route | Run `next-async-request-api` codemod, await access, remove casts before the compatibility period ends. No sync fallback on 16 |
| `middleware` renamed `proxy`; proxy is Node-only | 16 | Find `middleware.*`, named export, `runtime` config, `skipMiddlewareUrlNormalize` | Edge middleware loses its runtime; matcher or config drift can expose routes | Keep `middleware` if edge is required. Otherwise run `middleware-to-proxy`, rename export and flags, and verify matcher coverage. Roll back by restoring `middleware` and its config |
| `revalidateTag(tag, profile)` requires a cacheLife profile; one-argument form deprecated | 16 | Find all `revalidateTag(` calls and `unstable_` imports | Type error and changed invalidation semantics | Add a profile such as `'max'`; use `updateTag` only in a Server Function for read-your-writes. On 15 keep the old signature |
| `updateTag`, `refresh`, stable `cacheLife` and `cacheTag` | 16 | Check imports from `next/cache` and mutation flows | New APIs unavailable on 15; `updateTag` is Server-Action-only | Gate by version. On 15 use the existing revalidation path |
| `cacheComponents: true` replaces PPR, `dynamicIO` and `useCache` flags | 16; not a rename-only change | Read `next.config` experimental flags and uncached data access | Build errors for uncached data; rendering and streaming change | Keep legacy flags while fixing routes, or adopt route by route. The `cache-components-instant-false` codemod can opt routes out temporarily on 16.3+ |
| Turbopack default for `next dev` and `next build` | 16 | Find custom `webpack` config or plugins that add one | Default build fails when a webpack config exists; chunking and build time change | Use `next build --webpack` to opt out, or migrate the config to Turbopack options. On 15 webpack remains the default |
| `next lint` removed; `next build` no longer lints | 16 | Read `package.json` scripts, `eslint` config key and CI lint step | Lint silently disappears from the build | Run ESLint or Biome directly; run `next-lint-to-eslint-cli`; remove the `eslint` config key. On 15 keep `next lint` until upgrade |
| `serverRuntimeConfig` / `publicRuntimeConfig` removed | 16 | Find `next/config`, `getConfig()` and runtime config keys | Startup or runtime failure; secrets risk if replaced with `NEXT_PUBLIC_` | Read `process.env` on the server, `NEXT_PUBLIC_` for client values, and `await connection()` before request-time reads. On 15 the old config still works |
| Image defaults change: local query strings, `minimumCacheTTL` 4h, no 16 in `imageSizes`, `qualities` `[75]`, local IP blocked, `maximumRedirects` 3 | 16 | Find local `src` with `?`, custom `quality`, `images.domains`, `next/legacy/image`, private image hosts, redirecting image URLs | Images 400, coerce quality, cache longer than expected, or stop loading | Configure `images.localPatterns.search`, `qualities`, `minimumCacheTTL`, `remotePatterns`, `maximumRedirects`; migrate off legacy image. Revert individual config values if needed |
| Every parallel-route slot requires `default.js` | 16 | List `@slot` folders without a `default` file | Build fails | Add `default.js` returning `null` or calling `notFound()`. This is additive and reversible |
| Scroll behaviour no longer overridden during navigation | 16 | Check global `scroll-behavior: smooth` and route transitions | Navigation can animate instead of jumping to top | Add `data-scroll-behavior="smooth"` to `<html>` only if the old behaviour was intended; otherwise keep new behaviour |
| Build output drops `size` and `First Load JS` | 16 | Inspect `next build` output and dashboards that parse it | Budgets and reports break; no direct replacement metric | Measure real routes with lab and field tooling; do not compare a removed metric |
| AMP, `unstable_rootParams`, some `devIndicators` options removed | 16 | Grep `next/amp`, `useAmp`, `amp` config, `unstable_rootParams`, removed indicator keys | Build failure or lost feature | Remove AMP or migrate to modern rendering; use `next/root-params`; delete removed indicator options |
| Node.js 20.9+, TypeScript 5.1+, browser floors | 16 | Read CI, Dockerfile, hosting runtime and `tsconfig` | Install or runtime failure on unsupported Node | Upgrade Node and TypeScript in CI and production first; keep the old major pinned until the runtime supports it |

## 3. Next.js 15 register

| Change | Minimum version | Detection | Impact | Fallback / rollback |
|---|---|---|---|---|
| Async Request APIs introduced with temporary sync access | 15 | Grep request APIs and prop access | Warnings now, removal in 16 | Adopt async now; use the codemod and temporary casts only with a removal date. On 14 the synchronous API remains |
| `fetch` not cached by default | 15 | Read every `fetch` call and segment `fetchCache` | Pages that relied on implicit caching become dynamic or slower | Add `cache: 'force-cache'` or `next: { revalidate }` deliberately; use `cache: 'no-store'` where dynamic is intended |
| Route Handler `GET` not cached by default | 15 | Read `route` files and `dynamic` exports | Handler cost and freshness change | Add `export const dynamic = 'force-static'` only for genuinely static GETs |
| Client router cache defaults changed | 15 | Check navigation freshness and `staleTimes` config | Back/forward and layout reuse differ; page segments are not reused on link navigation | Configure `staleTimes` only with a measured reason; verify with real navigation |
| `runtime = 'experimental-edge'` errors | 15 | Grep route segment config | Build error | Use `runtime = 'edge'`; codemod exists. On 14 both values worked |
| `@next/font` removed in favour of `next/font` | 15 | Grep `@next/font` | Build failure | Run the built-in font codemod and update imports |
| React 19 minimum; `useFormState` deprecated in favour of `useActionState` | 15 | Read React and type versions; grep `useFormState` | Peer conflicts and deprecated APIs | Upgrade React and types with the React 19 guide; migrate form state deliberately. Keep React 18 only by staying on an earlier Next.js major |

## 4. Next.js 14 and earlier

Do not reconstruct an old change list from memory. For every major at or below 14, read its own upgrade guide, check the Node.js and React minimums, inventory custom Babel, custom server, `next export`, legacy image and experimental flags, and inspect codemod support. Prefer sequential upgrades; a direct jump hides deprecations. The App Router became usable for production in 13.4, so a Pages Router app on 12 or 13 may need a framework upgrade first — two migrations, not one.

## 5. Register review checklist

- [ ] Every crossed major has a guide-derived entry, including 14 and earlier.
- [ ] Each entry has a detection step and an owner.
- [ ] Version-dependent claims name the minimum version.
- [ ] Removed APIs have a migration and a rollback, not only a codemod command.
- [ ] Caching changes are treated as behaviour changes, not just API changes.
- [ ] Runtime and Node changes were applied to CI and production, not only local.
- [ ] React, TypeScript and ESLint peer ranges were resolved without force flags.
- [ ] Unknown or unsupported jump paths are documented as stop conditions.

## Sources

- Next.js, *How to upgrade to version 16* (page last updated 2026-12-04; checked 2026-12-07): https://nextjs.org/docs/app/guides/upgrading/version-16
- Next.js, *How to upgrade to version 15* (page last updated 2026-10-15; checked 2026-12-07): https://nextjs.org/docs/app/guides/upgrading/version-15
- Next.js, *Codemods* (page last updated 2026-10-02; checked 2026-12-07): https://nextjs.org/docs/app/guides/upgrading/codemods
- Next.js, *Upgrading* (guide index; checked 2026-12-07): https://nextjs.org/docs/app/guides/upgrading
- React, *React 19 Upgrade Guide* (published 2024-04-25; checked 2026-12-07): https://react.dev/blog/2024/04/25/react-19-upgrade-guide
