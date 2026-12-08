# Config and layers

Nuxt merges configuration from several places. When a value is not what you set, find the layer that actually wins before editing.

## Precedence, highest last

1. Framework defaults and the Nuxt major's schema.
2. `extends` layers, in order (a layer's own `extends` is resolved too).
3. Your `nuxt.config.ts`.
4. Environment overrides read at runtime for `runtimeConfig` (`NUXT_*` variables).
5. Runtime overrides from the hosting platform or `NITRO_*` variables.

Some keys merge (objects, arrays appended by modules) and some replace. Do not assume a shallow override. Print the resolved value instead.

## Inspecting the resolved config

```bash
npx nuxt info
# or inspect the generated config types and the .nuxt directory
rg -n "yourKey" .nuxt nuxt.config.ts --glob '!node_modules'
```

For runtime config, log a redacted shape on the server, not the values:

```ts
const cfg = useRuntimeConfig(event)
console.log(Object.keys(cfg), Object.keys(cfg.public))
```

## Layers

- A layer is a full mini-app: `nuxt.config`, components, composables, pages, plugins, server routes.
- `extends: ['./some-app', '@scope/theme']` applies in order; later entries take precedence.
- Layers can collide on component names, route paths and server routes. Check the generated manifest when behavior is duplicated.
- Do not edit a layer you do not own to fix a local problem; override it in the app config or add a local file.

## Modules

Modules can change everything: auto-imports, components, server handlers, config defaults and build hooks.

```bash
rg -n "modules:|@nuxt/|@nuxtjs/" nuxt.config.ts
```

For a module-related bug, name the module and version, then disable it in a scratch branch to confirm the cause. Do not silently remove a module that the product depends on.

## Runtime config

- Private keys live only on the server.
- `runtimeConfig.public` is serialized into the payload and reachable by every client.
- Define a key in `nuxt.config` before setting a matching `NUXT_*` environment variable; arbitrary variables are not exposed.
- Values are cast by `destr` unless a schema is declared, so a numeric-looking secret can arrive as a number. Quote values that must remain strings.
- A value written into `nuxt.config` (including from `process.env` at build time) is embedded in the build output. Leave secrets empty there and supply them at runtime.
- Passing `event` to `useRuntimeConfig(event)` in server routes is recommended so runtime overrides apply.

## Common traps

| Symptom | Likely cause |
|---|---|
| Your value is ignored | A layer or module sets it later; env override replaces it |
| Works in dev, wrong in production | `.env` is read by the CLI in dev/build but not by the built server |
| Secret visible in HTML | It was put under `public` or rendered from server config into the payload |
| Number where a string was expected | `destr` casting of an unquoted `NUXT_*` value |
| Duplicate route/component | Layer and app both define it |
