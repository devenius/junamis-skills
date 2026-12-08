# Discovery and versions

Establish this before giving version-specific Nuxt advice. Write the evidence down in the task notes.

## Version probes

```bash
node -p "require('nuxt/package.json').version"
node -p "require('vue/package.json').version"
node -p "require('vite/package.json').version"
pnpm why nuxt
pnpm why nitro
pnpm why @nuxt/nitro-server
```

Read the lockfile when `pnpm why` is noisy. A global `nuxt` install is not evidence about the project.

## What the numbers mean

| Finding | Consequence |
|---|---|
| Nuxt 4.x | `srcDir` defaults to `app/`; `server/`, `shared/`, `public/`, `modules/` and `layers/` stay at the project root. |
| Nuxt 3.x | Source is at the project root. Do not move files unless the user is migrating. |
| `compatibilityVersion` / `future.compatibilityVersion` | Some defaults change before the next major. Read the resolved value, not the default for the major. |
| Vue 3.5.x | Current line. Nuxt 4.7.1 requires `^3.5.46`. |
| Vite 8.x | Default builder in current Nuxt. Plugin config may differ from Vite 5/6/7 projects. |
| Nitro v2 bundled packages (`@nuxt/nitro-server`) | Nuxt's own server packages are authoritative. The standalone `nitro` npm package is on a v3 pre-release at this check. |
| Nitro v3 enabled | Standalone Nitro v3 removed auto-imports and renamed utilities. Nuxt still injects its own server auto-imports; verify each utility against the installed packages. |

## Directory layout

Nuxt 4 (default):

```text
app/            app.vue, error.vue, pages/, layouts/, middleware/,
                components/, composables/, utils/, plugins/, assets/
server/         api/, routes/, middleware/, plugins/, utils/, types/
shared/         types/, utils/ shared by app and server
public/         static files served as-is
modules/        local Nuxt modules
layers/         local layers
nuxt.config.ts
```

Nuxt 3 and Nuxt 4 with the legacy layout put the app directories at the root. Check `srcDir` in the resolved config before assuming a path.

## Rendering mode

Collect:

- `ssr` in `nuxt.config.ts`;
- `routeRules` (per-route `ssr`, `prerender`, `swr`, `isr`, `redirect`, `proxy`, `headers`, `cors`, `streaming`, `appLayout`);
- `nitro.static`, `prerender.routes`, `prerender.crawlLinks`;
- `experimental.ssrStreaming` and `experimental.payloadExtraction`;
- whether the build command is `nuxt build`, `nuxt build --prerender` or `nuxt generate`.

## Preset

```bash
rg -n "preset|NITRO_PRESET|compatibilityDate" nuxt.config.ts .env* .github 2>/dev/null
```

Then confirm from the build output (`.output/nitro.json` or the deploy logs) rather than the config alone: hosting platforms often set the preset for you.

## Baseline

Before changing anything, capture the current behavior: the failing URL, its status and headers, the payload values, the console warning, and the build command that reproduces the state.

## When evidence is missing

If the Nuxt major, rendering mode or preset cannot be established, say so and stop. Ask for the lockfile entry, the `nuxt.config.ts` section or the failing request. Do not present a conditional guess as verified.
