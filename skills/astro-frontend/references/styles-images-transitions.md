# Styles, images and transitions

Astro-specific styling, image and view-transition details. Load this when CSS scope, media optimization or client-side navigation is the subject.

## Scoped styles

`<style>` in an `.astro` component is scoped to that component by default:

```astro
<style>
  h1 { color: red; }        /* compiles to h1[data-astro-cid-xxxx] */
</style>
```

Consequences:

- Low-specificity selectors are safe inside a component.
- Scoped styles do not apply to child components' internals. Wrap the child and style the wrapper, or use `:global()`.
- `<style is:global>` is unscoped. `:global(selector)` mixes global selectors into a scoped block:

```astro
<style>
  h1 { color: red; }            /* scoped */
  article :global(h1) { margin: 0; }  /* global target, scoped parent */
</style>
```

- `define:vars={{ color }}` exposes frontmatter values as CSS custom properties.
- `class:list={['a', { b: cond }]}` builds class strings.
- Imported CSS is global. Import order matters, and importing a component also applies its CSS even if the component is never rendered. Import the layout first.
- Cascade order in a page: `<link>` tags, then imported styles, then scoped styles. Specificity still wins over order.

## Images

| Need | Use |
|---|---|
| Local image in `src/`, optimized | `import img from '../assets/x.png'` then `<Image src={img} alt="…" />` |
| Multiple formats or sizes | `<Picture src={img} formats={['avif', 'webp']} alt="…" />` |
| Unprocessed / public file | `<img src="/images/x.jpg" alt="…" />` |
| Remote, optimized | `<Image src="https://…" alt="…" width height />` plus `image.domains` / `remotePatterns` |
| Image URL for an endpoint | `getImage()` on the server |

Key rules:

- `alt` is mandatory on `<Image />` and `<Picture />`; use `alt=""` for decorative images.
- Local images in `src/` are transformed and hashed; `public/` images are copied as-is.
- Remote images from unauthorized sources render but are not optimized.
- Sharp is the default service; strict package managers may need it installed explicitly.
- Responsive behavior comes from `layout` (and optionally global `image.layout`), which generates `srcset`/`sizes`; `image.responsiveStyles` adds the matching global CSS.
- On prerendered pages transformation happens at build; on on-demand pages it happens per request, which can add cost.
- In framework components, import the asset and use the framework's own `<img>` syntax.

## View transitions

Two different things share the name:

- **Browser-native cross-document transitions** add animation between documents without changing how the MPA works or adding Astro's router.
- **`<ClientRouter />`** from `astro:transitions` intercepts navigation and gives SPA-like behavior plus Astro's transition features. It brings shared state and persistent elements, and also the need to re-initialize scripts.

```astro
---
import { ClientRouter } from 'astro:transitions';
---
<head>
  <ClientRouter />
</head>
```

Directives:

- `transition:name` pairs elements across pages.
- `transition:animate` chooses `fade` (default), `slide`, `none`, `initial` or a custom animation.
- `transition:persist` keeps an element or island alive across navigation; `transition:persist-props` also keeps its props.

Lifecycle events on `document`, in order: `astro:before-preparation`, `astro:after-preparation`, `astro:before-swap`, `astro:after-swap`, `astro:page-load`. Re-bind scripts on `astro:page-load`.

## Accessibility checklist

- Every image has purposeful alt text (or empty alt when decorative).
- Heading order is logical in the rendered HTML, not just in the source components.
- Interactive islands are keyboard reachable and have visible focus before and after hydration.
- `<ClientRouter />` pages have a real `<title>` for route announcements.
- Reduced motion is respected; do not rely on animation to convey state.
- Content reflows at 320 CSS px and remains usable at 200% text size and 400% zoom.
