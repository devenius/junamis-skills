---
name: astro
description: "Use for broad or mixed Astro work that crosses more than one concern: planning a content-driven site, adding a feature that spans pages, islands, content and rendering, reviewing an Astro slice before release, or deciding which Astro capability applies. Entry point to the four astro capabilities; discovers the installed Astro major, output mode, adapter and integrations first, maps boundaries, then selects the smallest useful set instead of loading the whole family."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: astro
  category: full-stack
  kind: framework
---

# Astro

## Purpose and activation

Plan and review Astro work at the level where rendering strategy, island boundaries, content source, framework integrations and deployment meet. Astro is a content-first multi-page framework: pages and components render to HTML at build time by default, and JavaScript reaches the browser only where an island explicitly asks for it. The family exists because these decisions are coupled. An output-mode change decides which routes may read cookies, a `client:*` directive decides what ships to the browser, an adapter decides which rendering and caching behavior is real, and an integration decides which component syntax is even valid.

The outcome is a scoped Astro design or change with a recorded version, output mode, adapter and integration set, an island map, the minimum set of `astro-*` capabilities plus cross-domain skills, one vertical slice that includes loading, empty, error, unauthorized and success paths where they apply, and verification against the project's real build and target.

Activate when:

- the request names Astro but not a specific concern ("build the docs section", "our Astro site is slow to change");
- several concerns interact: routing, islands, content, rendering, integrations and deployment;
- you must choose an output mode, an adapter, a UI framework integration or an island strategy;
- you are reviewing an existing Astro feature before release;
- the same symptom could belong to rendering, hydration, content loading or the adapter.

Deactivate once the task resolves to one capability; load that child directly. Do not carry the family for a narrow bug.

## When not to use

- One `.astro` component's markup, slots, styles, images, transitions or island directive: use `astro-frontend`.
- A route's static/on-demand decision, `prerender`, endpoints, middleware, streaming or cache headers: use `astro-rendering`.
- Collections, schemas, Markdown/MDX processing or CMS loading: use `astro-content`.
- Adapters, image service configuration, sitemap/SEO delivery or platform deployment: use `astro-deployment`.
- Generic layout, navigation, forms, feedback or design-system method: use `frontend` and its capabilities.
- Framework component internals (React hooks, Svelte runes, Vue reactivity): use `react`, `svelte`, `vue` or `solidjs`.
- Vite plugin or build internals: use the `vite` family.
- Test strategy, fixtures or CI: use `testing`; rollout and rollback: use `devops-deployment`.
- A live production incident: stabilize and roll back first; return to design after recovery.

## Project discovery

Record evidence, not a memory of "current Astro". Every version-dependent claim later needs the discovered version, the check and a fallback.

| Area | Evidence to collect |
|---|---|
| Astro version | `package.json`, the lockfile, `node -p "require('astro/package.json').version"`, and the Node version against the published engine range (`>=22.23.4` for astro 7.4.x). Note prereleases, duplicates and pinned forks. |
| Output mode | `astro.config.*` `output` (`static` is the default; `server` renders on demand by default) and any per-route `export const prerender`. |
| Adapter | `@astrojs/node` (and its `mode`), `@astrojs/vercel`, `@astrojs/netlify`, `@astrojs/cloudflare`, or none. Record version and peer range. |
| Integrations | The `integrations[]` array: framework renderers, MDX, sitemap, Tailwind, image service, Partytown and others. |
| UI frameworks | Which renderer integrations are installed and which components use each one. |
| Content | `src/content.config.ts` (or `src/live.config.ts`), loaders, schemas, Markdown processor (Sätteri is the v7 default) and CMS sources. |
| Routing and request path | `src/pages/`, dynamic routes and `getStaticPaths`, endpoints, `src/middleware.ts`, and `src/fetch.ts` (reserved in v7). |
| Islands | Every `client:*` and `server:defer`, its framework, and whether an adapter is present for server islands. |
| Configuration | `output`, `adapter`, `image`, `security.csp`, `cache`, `routeRules`, `vite` and experimental flags. |
| Quality gates | The exact type-check, lint, test, build and preview commands CI enforces. |
| Acceptance | The observable outcome and the evidence that proves it: a built page, a request trace, a test, a preview smoke check. |

If the Astro major, output mode or adapter cannot be established where the advice depends on it, stop and report the missing evidence. Do not present a conditional guess as verified.

## Workflow

1. **State the outcome.** One or two sentences: what must be true for the visitor or operator, and how it will be observed.
2. **Discover the stack.** Complete the table above and record exact versions. Capture a baseline on the unmodified tree.
3. **Classify the request.** Greenfield site, feature slice, review, migration or incident. Name the single outcome that defines done.
4. **Map the request path.** Build or request → route → render mode → component/island → adapter → response. Mark only the boundaries the task changes.
5. **Select minimally.** Use the child table below. Record why each selected child is needed and why each adjacent child is not. A narrow slice loads one or two children, not four.
6. **Plan one vertical slice.** Include the authorization path and the error path, not only the happy path. Name the rollback.
7. **Decide under version constraints.** Prefer the project's existing convention. For a newer API, state the minimum version, migration cost and fallback.
8. **Verify and report.** Run project-native checks plus one task-specific scenario. For rendering or adapter changes, smoke-test the real target. Report evidence, unknowns and residual risk.

### Child selection

All four children are independently selectable; never require all of them.

| Child | Load when | Do not load when | Use instead |
|---|---|---|---|
| `astro-frontend` | Components, layouts, slots, island directives, scoped styles, images, view transitions or accessibility are central. | The question is whether a route is static or on demand. | `astro-rendering` |
| `astro-content` | Collections, schemas, Markdown/MDX pipeline, loaders or CMS integration are central. | The content already exists and only its presentation changes. | `astro-frontend` |
| `astro-rendering` | Static versus server output, `prerender`, endpoints, middleware, streaming or caching headers are central. | The output mode is fixed and the question is a component's behavior. | `astro-frontend` |
| `astro-deployment` | Adapter choice or configuration, image service, sitemap/SEO delivery or platform deploy is central. | The target is fixed and unchanged. | `devops-deployment` for the rollout |

### Cross-domain composition

Add a cross-domain skill only for a concern the task actually has:

- `frontend` / `frontend-*` for layout, navigation, forms, feedback, accessibility and SEO method; the Astro family owns only the Astro adaptation.
- The matching framework skill (`react`, `vue`, `svelte`, `solidjs`) for component semantics inside an island; Astro owns the hydration boundary, not the framework's internals.
- `html-css` for markup and CSS fundamentals below application structure.
- `typescript` for collection, prop, endpoint and `Astro.locals` typing.
- `testing` for strategy, fixtures and CI; `performance` for measurement method and budgets.
- `security` for threat modelling and secret handling; `devops` / `devops-deployment` for rollout, health checks and rollback.
- `vite` (and its children) when Vite configuration or plugin behavior, rather than Astro configuration, is the real subject.

A narrow task loads one child and at most one adjacent skill. Loading the whole frontend, framework and testing catalog produces contradictory advice and hides the decision.

## Correctness, security and operations

- **Version before API.** Output modes, Vite major, Zod version, Markdown processor, compiler strictness and content-collection API all depend on the installed major. Astro 7 uses Vite 8, a Rust compiler that rejects unclosed tags, Sätteri as the default Markdown processor and `compressHTML: 'jsx'` by default; Astro 6 moved to Vite 7 and Zod 4 and removed legacy collections. State the range and the discovery step.
- **Static output is public.** Prerendered HTML is served to everyone. Never put secrets, tokens or per-user data in a component that can be prerendered, and never shared-cache a personalized response.
- **Server is the trust boundary.** Middleware, `locals`, a hidden button and a layout are not authorization. Enforce authorization where server data is read and where mutations happen, and validate input at that boundary.
- **Islands are a correctness boundary.** By default Astro strips client JavaScript. A `client:*` directive works only on a directly imported UI framework component; `client:only` skips server rendering, so it cannot use server data; props passed to hydrated islands must be serializable.
- **The adapter owns the runtime.** Do not assume Node APIs under Cloudflare or Vercel. Read the adapter's documented options rather than inventing them.
- **Images and content are untrusted input.** `alt` is required by `<Image />` and `<Picture />`; authorize remote image sources; validate collection schemas; treat `set:html` as an XSS sink.
- **Accessibility survives the framework.** Islands must keep names, focus order and keyboard behavior; the `<ClientRouter />` route announcer depends on a real `<title>`.
- **Prefer the existing convention.** A new pattern needs a reason and an owner; do not rewrite working routing, rendering or styling to match a newer tutorial.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| Wrong Astro major assumed | Read the lockfile and installed package; downgrade the recommendation or state the upgrade prerequisite. |
| Output mode misunderstood | Re-read `output` and every `prerender` export; reproduce the route in the real build before advising. |
| Adapter mismatch | Confirm the adapter and its peer range; reproduce the failure on the target runtime rather than in dev only. |
| Island never hydrates | Check the component is a UI framework component imported directly into `.astro`, that the directive is valid, and that its framework renderer is installed. |
| `client:only` with server data | Move the data into a serializable prop from the parent `.astro` file, or use a server-rendered island. |
| Per-user content prerendered or cached | Mark the route on demand, set a private cache policy and authorize the data; test as two users. |
| Integration conflict | Identify which integration owns the syntax or plugin; remove or isolate the duplicate rather than layering a workaround. |
| Broken build after upgrade | Read the major upgrade guide; the v7 compiler rejects invalid HTML that older compilers tolerated. |
| Over-composition | Return to the child table and justify each loaded skill with a concrete artifact or check. |
| Unknown version, output mode or target | Report `blocked`, name the missing evidence and the smallest decision needed; do not guess. |

## Verification and completion criteria

Run the project's own commands and distinguish **passed**, **failed** and **not run**:

```bash
pnpm exec astro check        # types and template diagnostics
pnpm exec astro build        # production build for the configured output
pnpm exec astro preview      # smoke-test the built output
pnpm test                    # if the project defines tests
```

Add task-specific evidence: the rendered HTML of the changed route, a request trace for an on-demand route, an island that hydrates in the browser, a two-user check for personalized output, or a preview check on the real adapter.

Complete when:

- the Astro version, output mode, adapter and integrations are recorded with evidence;
- the island map and the touched rendering boundaries are explicit;
- selected and deliberately omitted capabilities are justified;
- no secret or per-user value is prerendered or shared-cached;
- loading, empty, error, unauthorized and success paths are covered where they exist;
- the relevant checks ran and their results are reported;
- unknowns and residual risk are listed with a next check.

## Related first-party skills

Load on demand; none is mandatory. All four `astro-*` children are part of this family.

- Children: `astro-frontend`, `astro-content`, `astro-rendering`, `astro-deployment` — select with the table above.
- `frontend`, `frontend-accessibility`, `frontend-seo`, `frontend-performance`, `frontend-layout`, `frontend-feedback` — shared UI method. The Astro family owns only the Astro adaptation.
- `html-css` — markup and CSS fundamentals.
- `react`, `vue`, `svelte`, `solidjs` — component semantics inside islands.
- `typescript` — collection, prop, endpoint and locals typing.
- `testing`, `performance`, `security`, `devops`, `devops-deployment` — canonical homes for test strategy, measurement, threat modelling, operations and rollout.
- `vite`, `vite-configuration`, `vite-builds` — the build tooling beneath Astro.

If a named skill is absent in the installed set, apply this family's method and record the gap; do not invent the missing guidance.

## External recommendations

None. `catalog/external-skills.yaml` lists no Astro-specific external skill at authoring time, and none should be invented. Any future recommendation must be optional, disabled by default, license-checked and never bundled. First-party fallback: this family, its children and the official Astro documentation.

## Sources

- Astro documentation, "Upgrade Astro": latest release **Astro 7.4.14**; Node engine `>=22.23.4`; Vite 8. https://docs.astro.build/en/upgrade-astro/ (accessed 2026-12-08).
- Astro documentation, "Upgrade to Astro v7": Vite 8, Rust compiler, Sätteri default, `compressHTML` default, `@astrojs/db` removal. https://docs.astro.build/en/guides/upgrade-to/v7/ (accessed 2026-12-08).
- Astro documentation, "Upgrade to Astro v6": Node 22, Vite 7, Zod 4, legacy collections removed. https://docs.astro.build/en/guides/upgrade-to/v6/ (accessed 2026-12-08).
- Astro documentation, "Islands architecture" and "Template directives reference". https://docs.astro.build/en/concepts/islands/ and https://docs.astro.build/en/reference/directives-reference/ (accessed 2026-12-08).
- npm registry metadata for `astro@7.4.14` (dependency `vite ^8.4.0`, engine `node >=22.23.4`). https://registry.npmjs.org/astro/latest (checked 2026-12-08).

Exact versions and caveats are in [references/sources.md](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Islands and components](references/islands-and-components.md) | Mapping a page's islands, choosing a client directive, or deciding what belongs in `.astro` versus a framework component |
| [Rendering and deployment](references/rendering-and-deployment.md) | Comparing static, on-demand and hybrid shapes, or connecting an output mode to an adapter and cache |
| [Failure modes](references/failure-modes.md) | A hydration, rendering, content or adapter symptom needs a cause, evidence and a recovery path |
| [Sources](references/sources.md) | Checking the exact page, package version or date behind a claim, or recording dated evidence |
