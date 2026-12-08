# Components and layouts

Practical patterns for `.astro` components, prop contracts, slots and layout composition. Load this when writing or reviewing the Astro layer of a page.

## Component anatomy

```astro
---
// Runs on the server only (build time, or request time when on demand)
interface Props {
  title: string;
  tone?: 'neutral' | 'warning';
}
const { title, tone = 'neutral' } = Astro.props;
---
<section class:list={['card', `card--${tone}`]}>
  <h2>{title}</h2>
  <slot />
</section>
<style>
  .card { padding: 1rem; }
  .card--warning { border-color: tomato; }
</style>
```

- The frontmatter is server-only: no `window`, no event handlers, no browser state.
- `Astro.props`, `Astro.slots`, `Astro.url`, `Astro.request`, `Astro.cookies`, `Astro.locals`, `Astro.redirect` and `Astro.response` are the common globals. Cookies and the request body only exist on on-demand routes.
- Template expressions escape by default. `set:html` and `set:text` are the explicit exceptions.

## Props

- Type props with a local `Props` interface; Astro picks it up automatically.
- Pass the narrowest shape. Avoid forwarding an entire collection entry when three fields are used.
- Default values in the destructuring rather than in the template.
- Remember that hydrated framework components receive only serializable props.

## Slots

- `<slot />` renders children.
- `<slot name="header" />` renders `slot="header"` children.
- A fallback inside the slot (`<slot>Default</slot>`) is useful for optional regions.
- Slots are static composition. If content must vary by interaction, that variation belongs in an island, not in slot gymnastics.

## Layouts

A layout is a component that wraps page content. Compose rather than accumulate:

- one document layout with `<html>`, `<head>`, `<body>` and the global stylesheet import;
- section layouts for blog, docs or dashboard chrome;
- page-level components for the actual content.

```astro
---
// src/layouts/Docs.astro
import Base from './Base.astro';
const { title, headings } = Astro.props;
---
<Base title={title}>
  <aside>{headings.map((h) => <a href={`#${h.slug}`}>{h.text}</a>)}</aside>
  <main><slot /></main>
</Base>
```

Keep the `<head>` owned in one place so title, description, canonical URL and view-transition setup are consistent.

## Attribute forwarding

HTML attributes do not cross component boundaries automatically:

```astro
---
const { class: className, id, ...rest } = Astro.props;
---
<article class={className} id={id} {...rest}><slot /></article>
```

With the default scoped-style strategy, forwarding the rest of the props also forwards the `data-astro-cid-*` attribute that lets parent-scoped styles reach the child. If `scopedStyleStrategy` is `'class'` or `'where'`, that attribute is not needed.

## Anti-patterns

- A layout that does data fetching, rendering and navigation all at once.
- Passing non-serializable values (functions, class instances with methods) into hydrated islands.
- Re-implementing `frontend` layout or accessibility method inside an Astro component.
- Hiding content with CSS while leaving it focusable or exposed to assistive technology.
