# Islands and components

How Astro splits a page into static HTML and independently rendered islands, and how to choose the right boundary. Load this when mapping a page's islands or deciding what belongs in `.astro` versus a framework component.

## The component model

An `.astro` component is HTML-only. It has:

- a **frontmatter script** between `---` fences, which runs on the server at build or request time;
- a **template** of HTML, expressions, components and directives;
- optional `<style>` and `<script>` tags.

Astro components have no client-side runtime, so they cannot be hydrated with a `client:*` directive. Their `<script>` tags are processed and bundled by Astro and run in the browser in global scope; use them for small behavior that does not need a framework.

```astro
---
const { title } = Astro.props;
---
<article>
  <h2>{title}</h2>
  <slot />
</article>
<style>
  article { border: 1px solid currentColor; }
</style>
```

### Layouts, slots and props

A layout is an ordinary Astro component that wraps page content. It receives children through the default `<slot />` and named regions through `<slot name="..." />`.

```astro
---
// src/layouts/Base.astro
---
<html lang="en">
  <head><slot name="head" /></head>
  <body><slot /></body>
</html>
```

Slots are a static composition mechanism. Astro components can pass Astro-generated children into framework components, but a framework component cannot import an `.astro` component. Keep the boundary one-directional.

## Islands

An **island** is an enhanced UI component on an otherwise static page.

- A **client island** is a UI framework component hydrated in the browser by a `client:*` directive.
- A **server island** is an Astro component rendered on demand, separately from the rest of the page, via `server:defer`.

Every UI framework component renders to HTML by default and ships no JavaScript. Only a directive turns it into an island. This is why Astro is fast by default and why "nothing is interactive" is usually a missing directive, not a broken framework.

### Client directives

| Directive | When it hydrates | Use for |
|---|---|---|
| `client:load` | Immediately on page load | Above-the-fold controls that must be interactive at once |
| `client:idle` | When the page finishes loading and `requestIdleCallback` fires (or the `load` event); accepts `{timeout}` | Lower-priority controls |
| `client:visible` | When the component enters the viewport (`IntersectionObserver`); accepts `{rootMargin}` | Below-the-fold or expensive widgets |
| `client:media={query}` | When a CSS media query matches | Controls shown only at certain sizes |
| `client:only="<framework>"` | On the client, skipping server rendering | Components that cannot render on the server |

Rules that cause most failures:

- The directive must be on a **UI framework component imported directly** into the `.astro` file. It does not work on dynamic tags or on components passed through a prop.
- `client:only` requires the framework name because Astro never runs the component on the server. It also means no server data and no SSR HTML.
- Props passed to a hydrated island must be **serializable**: plain objects, `number`, `string`, `Array`, `Map`, `Set`, `RegExp`, `Date`, `BigInt`, `URL`, typed arrays and `Infinity`. Functions cannot cross the boundary.
- Astro components are always rendered to HTML even when they contain hydrated islands.

### Server islands

`server:defer` turns an Astro component into a server island:

```astro
---
import Avatar from '../components/Avatar.astro';
import GenericAvatar from '../components/GenericAvatar.astro';
---
<Avatar server:defer>
  <GenericAvatar slot="fallback" />
</Avatar>
```

- Requires an adapter for on-demand rendering.
- The page is sent immediately with fallback content; the island is fetched separately and swapped in.
- Props must be serializable, and the request is a `GET` with encrypted props in the query (or a `POST` when the URL would exceed practical length, which loses cacheability).
- Inside the island, `Astro.url` is the island endpoint, not the page URL; read the `Referer` header if the page URL is needed.
- Rolling or multi-region deployments should set a shared `ASTRO_KEY` so encryption and decryption stay in sync.

## Choosing the boundary

Ask, in order:

1. **Does it need browser interactivity?** If no, keep it as an `.astro` component or an unhydrated framework component.
2. **Does it need personalization or slow server work?** Prefer a server island when the rest of the page can stay static and cacheable.
3. **When must it become interactive?** Choose the weakest directive that meets the UX need: `visible` before `idle` before `load`.
4. **Which framework?** Use the one already present in the project. Mixing frameworks is supported but multiplies renderer and bundle cost; a page that only needs one should use one.
5. **What data crosses the boundary?** Pass the smallest serializable shape; fetch and authorize on the server.

## Accessibility at the boundary

Hydration timing is an accessibility concern. A widget that only becomes keyboard-operable after `client:visible` must not be reachable-but-inert before it hydrates; reserve its space and provide a usable fallback. Keep semantic HTML in the Astro layer where possible, and give every hydrated control a name, focus style and keyboard model.
