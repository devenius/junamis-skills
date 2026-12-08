---
name: nuxt
description: "Use for broad or mixed Nuxt work that spans more than one concern: discovering whether a project is Nuxt 3 or 4, which Nitro preset and rendering mode it uses, and which modules and config layers are active; planning a full-stack Vue feature across pages, server routes, data fetching and deployment; or deciding which Nuxt capability applies. Family entry point: it establishes conventions and constraints first, then selects the smallest useful set of nuxt-frontend, nuxt-backend, nuxt-data-rendering and nuxt-deployment instead of loading all four."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: nuxt
  category: full-stack
  kind: framework
---

# Nuxt

## Purpose and activation

Plan, review or unblock Nuxt work where the Vue app, the Nitro server, data fetching and the deployment target meet. The family exists because a Nuxt problem is rarely only a Vue problem: the same symptom can come from a page component, a server route, a payload cache key, a route rule or a Nitro preset.

The outcome is a scoped Nuxt change or review with a recorded Nuxt major, directory layout, rendering mode and preset; an ownership map for each value; the minimum set of Nuxt capabilities; one vertical slice covering loading, empty, error and success paths; and verification using the project's real commands.

Activate when:

- a request names Nuxt but not a specific concern ("our Nuxt app is slow", "add an account area");
- several concerns interact (page, server route, SSR payload, route rules, deployment);
- you must decide between SSR, SPA, prerender or hybrid rendering;
- you are reviewing an existing Nuxt feature before release;
- the same symptom could belong to the Vue app, the server, the data layer or the host.

Deactivate once the task resolves to one capability; load that child directly.

## When not to use

- Vue syntax, reactivity, component contracts or Vue Router in a non-Nuxt app: use `vue` and its children.
- Generic UI method (layout, navigation, forms, accessibility, feedback): use `frontend` and `frontend-*`.
- Nitro-only server work in a non-Nuxt project: use `nodejs` plus `backend` guidance.
- Hosting, DNS, TLS or CI/CD pipeline design: use `devops` and its children.
- A narrow bug that is already clearly a hydration, fetch or middleware problem: load the matching child instead of the family.

## Project discovery

Record evidence, not a memory of "current Nuxt".

| Area | Evidence to collect |
|---|---|
| Nuxt major | `package.json`, lockfile, `nuxt --version`, `node -p "require('nuxt/package.json').version"`. Nuxt 4 defaults `srcDir` to `app/`; Nuxt 3 used the project root. Check `compatibilityVersion` and `future.compatibilityVersion`. |
| Vue major | `node -p "require('vue/package.json').version"`; Nuxt 4.7.1 requires Vue ^3.5.46. |
| Build tool | Vite (default) or another builder; Vite major from the lockfile. |
| Nitro | Preset from `nuxt.config.ts` `nitro.preset` or `NITRO_PRESET`; Nitro packages in the lockfile; do not assume the standalone `nitro` dist-tag matches. |
| Rendering | `ssr` setting, `routeRules`, prerender config, `experimental.ssrStreaming`, and whether `nuxt generate` or `nuxt build` is used. |
| Directory layout | `app/` vs root-level `pages/`, `components/`, `composables/`, `layouts/`, `middleware/`, `plugins/`, `server/`, `shared/`, `public/`, `modules/`, `layers/`. |
| Modules | `modules` in the config, `@nuxt/*` packages, and what each auto-imports or changes. |
| Config layers | `extends`, layer directories, `.nuxtrc`, environment files, and which layer wins for the setting you touch. |
| Auto-imports | `imports.dirs`, `imports.scan`, `imports.autoImport`, component prefixes, and any generated `.nuxt` types. |
| Commands | The exact dev, typecheck, test, build and preview scripts, and the CI commands. |
| Acceptance | The observable outcome and the evidence that proves it: a route response, a payload value, a test, a build artifact. |

If the Nuxt major or rendering mode cannot be established, stop before recommending APIs. Report the missing evidence.

## Workflow

1. **State the outcome.** What must be true for the user, and how it will be observed.
2. **Discover the stack.** Fill the table above and capture a baseline result on the unmodified tree.
3. **Classify the work.** Greenfield feature, change, review, migration, rendering bug, deployment issue or incident. Name the single outcome that defines done.
4. **Map ownership.** For each value name the owner: component state, composable, `useState`, URL/route, `useFetch`/`useAsyncData` key, server route, runtime config or derived value.
5. **Select minimally.** Use the child table; record why each child was selected or rejected. A narrow task loads one child and at most one adjacent skill.
6. **Plan one vertical slice.** Include loading, empty, error, unauthorized and success paths, plus the navigation or mutation that proves the design.
7. **Decide under project constraints.** Prefer the existing conventions and Nuxt major. When recommending a newer API, state the minimum version and the fallback.
8. **Implement or review, then verify.** Keep the change scoped. Run project-native typecheck, lint, test, build and one task-specific scenario. Report evidence, unverified assumptions and residual risk.

### Child selection

All four children are independently selectable. Never require all of them.

| Child | Load when | Do not load when | Use instead |
|---|---|---|---|
| `nuxt-frontend` | Pages, layouts, route middleware, components, auto-imports, `useState`, composables, error pages or hydration are central. | The task is server-only or purely a fetch/cache question. | `nuxt-data-rendering`, `nuxt-backend` |
| `nuxt-backend` | Nitro routes, server middleware, request validation, sessions, runtime config on the server or server utilities are central. | The question is a page-level fetch or a rendering mode. | `nuxt-data-rendering`, `backend-*` |
| `nuxt-data-rendering` | `useFetch`/`useAsyncData`/`$fetch`, keys and caching, server vs client fetching, payload, route rules, hybrid rendering or streaming are central. | The task is a component bug or a server handler. | `nuxt-frontend`, `nuxt-backend` |
| `nuxt-deployment` | Nitro presets, `.output`, assets, SEO files, runtime compatibility, edge/node targets or base URL are central. | The app behavior is the subject and deployment is unchanged. | `devops-deployment` |

### Cross-domain composition

Add a cross-domain skill only for a concern the task actually has:

- `vue` / `vue-*` for Vue core semantics; Nuxt owns its conventions and adaptations, not a copy of Vue.
- `frontend` / `frontend-*` for shared UI method, accessibility, SEO and performance budgets.
- `typescript` for non-trivial page, server route or payload typing.
- `testing` / `testing-*` for strategy, fixtures and CI; Nuxt-specific harnesses belong here.
- `devops-deployment` for hosting, release and verification; `nuxt-deployment` owns the Nuxt preset and output.
- `authentication-authorization` for the authorization model; Nuxt owns how it is wired into middleware and server routes.

A narrow task loads one child and at most one adjacent skill. Loading the whole family plus the frontend and backend catalogs produces contradictory advice.

## Correctness, security and operations

- **Discover before advising.** Nuxt 4 is the current major (4.7.1 on npm at this check). Nuxt 4 moved the app source to `app/` by default and keeps `server/` at the project root. Do not apply Nuxt 4 layout advice to a Nuxt 3 tree without checking `compatibilityVersion`.
- **Rendering is a product decision.** SSR, SPA, prerender, ISR/SWR and edge rendering change data freshness, SEO, cost and failure behavior. Do not flip a mode to fix a symptom.
- **Server is a trust boundary.** Client middleware is UX, never authorization. Enforce authorization in server routes or an external API.
- **Public config is public.** Anything in `runtimeConfig.public` reaches the client and the payload. Secrets stay in private runtime config and server code.
- **Payload is state.** Data captured on the server is reused during hydration. A non-deterministic value in a payload or template causes hydration mismatch.
- **One source of truth per value.** Do not copy `useFetch` data into `useState`, or keep URL and store copies of the same filter.
- **Version-dependent advice.** Nuxt 4 layout, `useFetch` options, payload extraction defaults, route rules and Nitro v3 behavior all depend on the installed versions. Confirm before relying on an option name.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| Nuxt 3/4 layout conflation | Check the major and `srcDir`; restate which directories are scanned; move files only as an explicit migration |
| Config-layer surprise | Print the resolved config (`nuxt.config` + `extends` + `.nuxtrc` + env); change the layer that actually owns the value |
| Module auto-import collision | Inspect the generated imports and component names; rename or disable the offender; prefer explicit imports at the clash |
| Rendering mode used as a fix | Reproduce the symptom in the current mode; fix the data or hydration cause; change mode only with a measured reason |
| Payload leak | Check what `useFetch`/`useAsyncData` return and what `runtimeConfig.public` contains; trim with `pick`/`transform` |
| Server/app boundary violation | Move server-only code under `server/`; do not import Vue app code into server routes |
| Preset mismatch | Read the lockfile and build output; reproduce with the preset the host actually uses |
| Over-composition | Return to the selection table and justify each loaded skill by a concrete concern |
| Blocked (unknown major, no reproduction, no environment) | Report `blocked`, state the missing evidence and the smallest decision needed |

## Verification and completion criteria

Run the project's own commands, not substitutes. Record exact commands and distinguish **passed**, **failed** and **not run**.

Typical evidence, adjusted to the discovered toolchain:

```bash
node -p "require('nuxt/package.json').version"
pnpm exec nuxt typecheck        # or the project's typecheck script
pnpm exec eslint .
pnpm test
pnpm build                     # or pnpm generate for a prerendered target
```

Add the task-specific check: a request to the changed route, a payload inspection, a hydration smoke test, a route-rule response header check, or a build of the actual preset.

Complete when:

- the Nuxt major, layout, rendering mode, preset and Vue version are recorded with evidence;
- the ownership map and touched boundaries are explicit;
- selected and deliberately rejected children are justified;
- loading, empty, error, unauthorized and success paths are covered where they exist;
- security and hydration implications are addressed, not deferred silently;
- the relevant checks ran and their results are reported;
- unverified assumptions and residual risk are listed with a next check.

## Related first-party skills

Load on demand; none is mandatory. If a named skill is absent, use this family's method and record the gap.

- `nuxt-frontend`, `nuxt-backend`, `nuxt-data-rendering`, `nuxt-deployment` — the four children. Select with the table above.
- `vue` and `vue-*` — Vue core semantics that Nuxt builds on.
- `frontend` and `frontend-*` — shared UI, accessibility, SEO and performance method.
- `typescript`, `nodejs` — language and runtime detail.
- `testing` and `testing-*` — test strategy and harnesses.
- `devops` / `devops-deployment` — hosting, release and operational verification.
- `authentication` / `authentication-authorization` — the authorization model Nuxt wires up.

## External recommendations

None. No Nuxt-specific entry exists in `catalog/external-skills.yaml` at this check. Use the official Nuxt and Nitro documentation and first-party guidance. Any future recommendation must be optional, disabled by default, license-checked and never bundled.

## Sources

- Nuxt, npm registry, https://registry.npmjs.org/nuxt/latest: latest `4.7.1`, requiring Vue `^3.5.46`, Vite `^8.4.0` and Node `^22.22.3 || ^24.15.0 || >=26.0.0`. Checked 2026-12-08.
- Nuxt documentation, https://nuxt.com/docs/4.x/getting-started/introduction and https://nuxt.com/docs/4.x/directory-structure: conventions, directories and server engine. Checked 2026-12-08.
- Nuxt rendering modes, https://nuxt.com/docs/4.x/guide/concepts/rendering: SSR, SPA, hybrid rendering and route rules. Checked 2026-12-08.
- Nuxt runtime config, https://nuxt.com/docs/4.x/guide/going-further/runtime-config: private vs public config and environment overrides. Checked 2026-12-08.

## Reference map

| File | Load when |
|---|---|
| [Discovery and versions](references/discovery-and-versions.md) | Establishing the Nuxt/Vue/Vite/Nitro versions, directory layout and rendering mode before advising |
| [Family selection](references/family-selection.md) | Choosing among the four Nuxt children and deciding which cross-domain skills to add |
| [Config and layers](references/config-and-layers.md) | A setting is overridden unexpectedly, or modules, `extends`, `.nuxtrc` and runtime config interact |
| [Failure modes](references/failure-modes.md) | A Nuxt symptom could come from the app, the server, the payload or the host and needs a cause |
| [Sources](references/sources.md) | Verifying a version claim or recording dated evidence |
