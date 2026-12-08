---
name: astro-frontend
description: "Use when building or reviewing the UI layer of an Astro project: authoring .astro components, layouts and slots, placing framework islands with client:* directives, scoping styles, optimizing images, enabling view transitions, or checking accessibility of the result. Covers the Astro-specific frontend adaptation; shared layout, forms, state and accessibility method stay in frontend* and framework internals stay in the matching framework skill."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: astro
  category: full-stack
  kind: capability
---

# Astro frontend

## Purpose and activation

Build the visible layer of an Astro site: `.astro` pages, layouts and components; framework islands and their hydration directives; component-scoped styles; optimized images; view transitions; and accessible output. Astro's default is to render everything to HTML and ship no JavaScript, so the central decisions are which components stay static, which become islands, and when each island hydrates.

Activate when:

- writing or reviewing `.astro` components, layouts, slots or props;
- adding a React, Vue, Svelte, Solid or Preact component and choosing a `client:*` directive;
- styling an Astro component and deciding between scoped, global and imported CSS;
- adding images, `<Image />` / `<Picture />`, or remote image sources;
- enabling view transitions or the `<ClientRouter />`;
- checking keyboard, focus, headings, alt text or route announcements in an Astro page.

The expected outcome is a component or page that renders the right HTML, hydrates only what needs it, keeps styles local where possible, serves optimized images with alt text, and is verified in the built output.

## When not to use

- A route's static/on-demand choice, `prerender`, endpoints, middleware, streaming or cache headers: use `astro-rendering`.
- Collections, schemas, Markdown/MDX processing or CMS loading: use `astro-content`.
- Adapter configuration, image service selection or deployment: use `astro-deployment`.
- The task spans several of the above and the concern is not yet isolated: start with `astro`.
- Vue/React/Svelte component internals (hooks, runes, reactivity): use `vue`, `react`, `svelte` or `solidjs`.
- Framework-neutral layout, forms, feedback, navigation or accessibility method: use `frontend` and the matching `frontend-*` capability.
- Raw HTML/CSS fundamentals: use `html-css`.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Astro version | `package.json` and lockfile; Node against the engine range (`>=22.23.4` for astro 7.4.x). |
| Output mode | `output` in `astro.config.*` and any `export const prerender`; it decides whether cookies and request data are available in this component's page. |
| Framework renderers | Which `@astrojs/*` integrations are installed and which components use each. |
| Existing components | The two or three nearest `.astro` components, layouts and islands; naming, props and slot conventions. |
| Styling | Scoped `<style>`, global CSS, Tailwind version, CSS modules, preprocessors, `scopedStyleStrategy`. |
| Images | Local `src/` versus `public/`, `<Image />` / `<Picture />` usage, `image.domains` / `remotePatterns`, installed `sharp`. |
| Navigation | Whether `<ClientRouter />` is used; where it is mounted; existing transition directives. |
| Accessibility baseline | Target standard, existing audits, supported browsers and assistive technology. |
| Acceptance | The rendered states to prove: viewport, zoom, keyboard, loading/empty/error, reduced motion. |

If the Astro major or framework renderer cannot be established, stop before naming version-dependent APIs.

## Workflow

1. **State the surface and outcome.** Which page or component changes, for whom, and how success is observed.
2. **Discover** the table above; separate observed facts from assumptions.
3. **Map the page.** List static regions, interactive regions, personalized regions and their data. Mark which need a client island, a server island or nothing.
4. **Author the Astro layer first.** Semantic HTML, headings, landmarks, slots and props. Keep as much as possible in `.astro`.
5. **Add islands deliberately.** Choose the weakest directive that meets the interaction need; verify the framework renderer exists.
6. **Style in the right scope.** Default to component-scoped styles; use `:global()` or `is:global` only for a named reason.
7. **Handle media and navigation.** Use `<Image />` / `<Picture />` with real alt text; add view transitions only with an accessibility plan.
8. **Verify in the built output.** Run the project checks, inspect the rendered HTML, and exercise the page by keyboard at narrow width and 200% zoom.

## Components, layouts and slots

An `.astro` component has a server-only frontmatter script, an HTML template and optional `<style>` / `<script>` tags. It has no client runtime, so it cannot be hydrated.

- Props come from `Astro.props`; pass the narrowest shape and type it with a local `interface Props`.
- `<slot />` is the default children region; `<slot name="..." />` is a named region filled with `slot="..."`.
- Layouts are components that wrap pages; keep one layout for document structure and compose section layouts rather than building a mega-layout.
- HTML attributes such as `class` do not pass through automatically. Accept and forward them explicitly:

```astro
---
const { class: className, ...rest } = Astro.props;
---
<div class={className} {...rest}><slot /></div>
```

## Islands and directives

Only a UI framework component imported directly into an `.astro` file can take a `client:*` directive.

| Directive | Hydrates | Default choice for |
|---|---|---|
| `client:load` | Immediately | Critical above-the-fold controls |
| `client:idle` | On idle (`{timeout}` optional) | Secondary controls |
| `client:visible` | In viewport (`{rootMargin}` optional) | Below-the-fold or heavy widgets |
| `client:media` | When a media query matches | Size-specific controls |
| `client:only` | Client only, no SSR | Components that cannot render on the server |

- Prefer no directive when the component is not interactive; an unhydrated framework component still renders HTML.
- `client:only` requires the framework name and cannot use server data; pass serializable props from the parent.
- Hydrated props must be serializable (plain objects, primitives, arrays, `Map`, `Set`, `Date`, `URL`, typed arrays and similar). Functions cannot cross the boundary.
- For personalized or slow server regions, prefer `server:defer` with `slot="fallback"` when an adapter is present.

## Styles

- `<style>` in an `.astro` component is scoped by default, compiled with a `data-astro-cid-*` attribute.
- `<style is:global>` opts out; `:global(selector)` mixes global rules into a scoped block.
- `class:list={[...]}` composes class names conditionally.
- `define:vars={{ ... }}` passes frontmatter values into CSS custom properties (and into scripts, which implies `is:inline`).
- Imported CSS is global and can leak even from an unused component; import shared CSS in the layout, before other imports, so its precedence is predictable.
- Scoped styles win over equally specific imported styles because they come last; higher specificity still wins.

## Images

- Import local images from `src/` so Astro can transform and hash them; `public/` files are copied untouched.
- `<Image />` and `<Picture />` from `astro:assets` require `alt` and infer dimensions to reduce layout shift. Use `alt=""` for decorative images.
- Remote images are optimized only for sources authorized in `image.domains` or `image.remotePatterns`; others render unprocessed.
- Sharp is the default service; under strict package managers it may need to be installed directly. A passthrough service exists for runtimes without image processing.
- Images in framework components use the framework's own syntax after importing the asset.

## View transitions and accessibility

`<ClientRouter />` from `astro:transitions` enables client-side routing with animated transitions. It is optional; a site can use native cross-document transitions without it.

- Transition directives: `transition:name`, `transition:animate` (`fade`, `slide`, `none`, `initial` or a custom animation), `transition:persist`, `transition:persist-props`.
- Bundled module scripts run once. Re-initialize behavior on `astro:page-load` or `astro:after-swap`; do not assume a full reload.
- The router announces the new page to assistive technology using the `<title>` first, then the first `<h1>`, then the path. Always provide a real `<title>`.
- It respects `prefers-reduced-motion` and disables transition animations when requested.
- Keep focus management intentional after navigation, and test the persisted and non-persisted cases.

## Correctness, security and operations

- **HTML validity is now enforced.** Astro 7's Rust compiler rejects unclosed tags and no longer silently repairs invalid nesting; fix markup rather than relying on the browser.
- **Whitespace changed in v7.** `compressHTML` defaults to `'jsx'`, which strips whitespace between inline elements. Add `{" "}` where a space matters.
- **Escaping is the default.** Normal expressions escape; `set:html` does not and is an XSS sink. Sanitize CMS or user HTML.
- **Islands are a data boundary.** Do not pass secrets or server-only objects to the client; pass a narrow serializable DTO.
- **Static output is public.** A prerendered component cannot read cookies, and any per-user markup in it leaks to everyone.
- **Accessibility is not optional at the island boundary.** Choose a directive that hydrates before the control must be keyboard-operable, or provide a usable fallback.
- **Media is content.** Alt text describes purpose, not the file name; captions and transcripts belong with audio/video.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| Island not interactive | Confirm it is a framework component imported directly, the directive is correct, and the renderer is installed. |
| `client:only` shows no data | Move server fetching to the `.astro` parent and pass serializable props, or use a server island. |
| Styles leak or do not apply to a child | Check scoping; wrap the child and style the wrapper, or use `:global()` deliberately. |
| Class prop ignored | Accept `class` as a prop and forward it with the rest of the props. |
| Image not optimized | Verify the image is in `src/`, the source is authorized, and Sharp is installed. |
| Transition scripts stop running | Re-bind on `astro:page-load`; use `transition:persist` only when state should survive. |
| Build error after upgrade | Read the v7 compiler message; close tags and fix invalid nesting. |
| Accessibility regression after hydration | Test keyboard order before and after hydration; adjust the directive or fallback. |

## Verification and completion criteria

```bash
pnpm exec astro check     # template, type and a11y diagnostics
pnpm exec astro build     # production build
pnpm exec astro preview   # inspect the built output
```

Add task evidence: the rendered HTML for the changed component, a keyboard pass at narrow width and 200% zoom, an island observed hydrating, an image with correct `srcset`/dimensions, and a reduced-motion check when transitions are involved.

Complete when:

- the Astro version, renderer set and output mode are recorded;
- static, client-island and server-island regions are deliberate and minimal;
- styles are scoped where possible and the exceptions are named;
- images have alt text and optimized sources;
- keyboard, focus, headings and reduced-motion behavior are checked;
- the project checks ran and their results are reported;
- unverified areas and residual risk are listed.

## Related first-party skills

- `astro` — family entry when the task spans several concerns.
- `astro-rendering` — when the question becomes static versus on-demand, endpoints or caching.
- `astro-content` / `astro-deployment` — content pipeline or adapter/image-service concerns.
- `frontend`, `frontend-accessibility`, `frontend-layout`, `frontend-feedback`, `frontend-seo` — shared UI method.
- `html-css` — markup and CSS fundamentals.
- `react`, `vue`, `svelte`, `solidjs` — framework internals inside islands.
- `typescript` — prop, slot and locals typing.
- `performance` / `frontend-performance` — measured budgets and Web Vitals.

## External recommendations

None. No Astro-specific external skill is listed in `catalog/external-skills.yaml` at authoring time. `vercel-design` and `anthropic-ui` apply to generic interface review only when a team has opted in and their licenses are checked; they are never bundled. First-party fallback: this skill plus `frontend-accessibility`.

## Sources

- Astro documentation, "Components", "Layouts", "Styles and CSS", "Images", "View transitions", "Front-end frameworks" and "Template directives reference". https://docs.astro.build/en/basics/astro-components/, https://docs.astro.build/en/guides/styling/, https://docs.astro.build/en/guides/images/, https://docs.astro.build/en/guides/view-transitions/, https://docs.astro.build/en/guides/framework-components/ (accessed 2026-12-08).
- Astro documentation, "Upgrade to Astro v7": Rust compiler and `compressHTML` default. https://docs.astro.build/en/guides/upgrade-to/v7/ (accessed 2026-12-08).
- Astro documentation, "Upgrade Astro": latest Astro 7.4.14, Node `>=22.23.4`. https://docs.astro.build/en/upgrade-astro/ (accessed 2026-12-08).
- npm registry: `astro@7.4.14`, `@astrojs/react@7.1.9`, `@astrojs/svelte@9.1.6`, `@astrojs/vue@7.1.6`. https://registry.npmjs.org/astro/latest (checked 2026-12-08).

Exact versions and caveats are in [references/sources.md](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Components and layouts](references/components-and-layouts.md) | Writing `.astro` components, typing props, composing layouts or forwarding attributes |
| [Islands and directives](references/islands-and-directives.md) | Choosing a `client:*` directive, debugging hydration or passing props across the island boundary |
| [Styles, images and transitions](references/styles-images-transitions.md) | Scoping CSS, optimizing images or adding view transitions with accessibility in mind |
| [Failure modes](references/failure-modes.md) | A component, island, style, image or transition symptom needs a cause and recovery |
| [Sources](references/sources.md) | Checking the exact page, package version or date behind a claim |
