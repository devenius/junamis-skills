# Astro deployment sources and version register

## When to load this reference

Load when a deployment claim depends on an Astro or adapter version, or when you need the exact URL behind an output, adapter, image or environment statement.

## Discovery commands

```bash
export PATH=/tmp/opencode/toolchain/node/bin:/tmp/opencode/toolchain/pnpm/bin:$PATH
node -p "require('astro/package.json').version"
node -p "require('@astrojs/node/package.json').version" 2>/dev/null
node -p "require('@astrojs/vercel/package.json').version" 2>/dev/null
node -p "process.version"
rg -n "output|adapter|prerender|site|base|image|env|session|compress" astro.config.*
rg -n "PUBLIC_|import.meta.env|astro:env|process\.env" src
rg -n "prerender" src/pages
```

## Version register (checked 2026-12-08)

| Package | Version observed | Peer or requirement | Consequence |
|---|---|---|---|
| `astro` | 7.4.14 | Node `>=22.23.4` | Current major is 7 |
| `vite` (Astro dependency) | `^8.4.0` | Vite 8 | Rolldown-based build |
| `@astrojs/node` | 11.1.15 | `astro ^7.2.1` | Standalone or middleware mode |
| `@astrojs/vercel` | 12.0.0 | `astro ^7.0.0` | Platform image service, ISR, skew protection |
| `@astrojs/netlify` | 8.2.14 | `astro ^7.0.0` | Netlify functions and static output |
| `@astrojs/cloudflare` | 14.4.10 | `astro ^7.4.0`, `wrangler ^4.125.0` | Workers/Pages runtime |
| `@astrojs/sitemap` | 3.7.7 | Astro 7 in its dev dependencies | Sitemap generation |
| `vite` | 8.4.2 | Node `^20.19.0 \|\| >=22.12.0` | Independent Vite projects |

## Verified deployment facts and their limits

- Static output is the default; `output: 'server'` and per-route `prerender` change the default only.
- An adapter is required for on-demand rendering, server islands, actions and sessions.
- A static build writes `dist/`; a server build writes `dist/client/` and `dist/server/`; the Node standalone entry is `dist/server/entry.mjs`.
- Node standalone serves `dist/client/` and applies immutable caching to hashed `_astro/` assets.
- `PUBLIC_` variables reach the client; other variables are server-only. `astro:env` can validate them.
- Runtime environment access differs by adapter (Node `process.env`, Deno `Deno.env`, Cloudflare bindings).
- Sharp is the default image service; adapters may provide another; passthrough disables transformation.
- Vercel ISR behavior (expiration, bypass token, exclude, draft mode, middleware mode) is adapter-specific and changes across versions.
- Sessions on ephemeral targets need a shared driver.

Limits: adapter options and defaults change between majors; these versions are a snapshot. Always read the installed adapter's documentation and the project's lockfile. Astro's docs describe the latest release, not necessarily the project's version.

## Sources

| Source | URL | Used for | Checked |
|---|---|---|---|
| Astro, *Deploy your Astro Site* | https://docs.astro.build/en/guides/deploy/ | Build output, hosting model | 2026-12-08 |
| Astro, *On-demand rendering* | https://docs.astro.build/en/guides/on-demand-rendering/ | Adapters, output, prerender | 2026-12-08 |
| Astro, *@astrojs/node* | https://docs.astro.build/en/guides/integrations-guide/node/ | Node modes, options, output paths | 2026-12-08 |
| Astro, *@astrojs/vercel* | https://docs.astro.build/en/guides/integrations-guide/vercel/ | Vercel options, ISR, images, skew | 2026-12-08 |
| Astro, *Using environment variables* | https://docs.astro.build/en/guides/environment-variables/ | `PUBLIC_`, `astro:env`, runtime access | 2026-12-08 |
| Astro, *Images* | https://docs.astro.build/en/guides/images/ | Image services, remote authorization | 2026-12-08 |
| npm registry, `astro` | https://registry.npmjs.org/astro/latest | Version, engines | 2026-12-08 |
| npm registry, `@astrojs/node` | https://registry.npmjs.org/@astrojs/node/latest | Version, peer | 2026-12-08 |
| npm registry, `@astrojs/vercel` | https://registry.npmjs.org/@astrojs/vercel/latest | Version, peer | 2026-12-08 |
| npm registry, `@astrojs/netlify` | https://registry.npmjs.org/@astrojs/netlify/latest | Version, peer | 2026-12-08 |
| npm registry, `@astrojs/cloudflare` | https://registry.npmjs.org/@astrojs/cloudflare/latest | Version, peers | 2026-12-08 |
| npm registry, `@astrojs/sitemap` | https://registry.npmjs.org/@astrojs/sitemap/latest | Version | 2026-12-08 |

## Citation format

```
Astro, *@astrojs/node* (adapter 11.1.15; checked 2026-12-08):
https://docs.astro.build/en/guides/integrations-guide/node/
```

Do not cite a search snippet or an unopened page as a primary source.
