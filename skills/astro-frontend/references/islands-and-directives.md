# Islands and directives

How hydration works in Astro and how to choose and debug a directive. Load this when an interactive component is involved.

## The rule

A UI framework component renders to HTML by default. A `client:*` directive turns it into an island. The directive only works on a framework component that is **directly imported** into the `.astro` file.

```astro
---
import Counter from '../components/Counter.jsx';
---
<Counter />                    <!-- static HTML, no JS -->
<Counter client:load />        <!-- hydrated immediately -->
<Counter client:visible />     <!-- hydrated when visible -->
```

Astro components (`.astro`) cannot be hydrated. They have no client runtime; use a `<script>` tag for small client behavior.

## Directive selection

| Directive | Priority | Behavior | Choose when |
|---|---|---|---|
| `client:load` | High | Hydrates on load | The control is above the fold and must work immediately |
| `client:idle` | Medium | Hydrates on idle; `{timeout}` caps the wait | Secondary controls |
| `client:visible` | Low | Hydrates when intersecting; `{rootMargin}` preloads nearby | Below-the-fold or expensive widgets |
| `client:media` | Low | Hydrates when the query matches | The control only exists at some sizes |
| `client:only` | High | Skips SSR, renders on the client | The component cannot render on the server |

Start at `visible` or `idle` for non-critical widgets and move up only when interaction or accessibility needs it earlier.

## Prop serialization

Supported prop types for hydrated islands include plain objects, `number`, `string`, `Array`, `Map`, `Set`, `RegExp`, `Date`, `BigInt`, `URL`, `Uint8Array`, `Uint16Array`, `Uint32Array` and `Infinity`.

Not supported: functions and anything that cannot be serialized. A callback prop works only during server rendering, so it cannot drive the hydrated component. Move the callback into the island itself, or use an event or custom-event pattern.

```astro
---
import Search from '../components/Search.jsx';
const initialQuery = new URL(Astro.request.url).searchParams.get('q') ?? '';
---
<Search client:idle initialQuery={initialQuery} />
```

## `client:only`

- Requires the framework name: `client:only="react"`, `"vue"`, `"svelte"`, `"solid-js"`, `"preact"`.
- No server HTML, no server data, no SEO content from that component.
- Use only for components that genuinely cannot render on the server (browser-only APIs at render time).
- Provide fallback content with `<div slot="fallback">…</div>`.

## Children and nesting

Astro can pass children to a framework component. React/Preact/Solid receive `children`; Svelte/Vue use `<slot />`. Named slots map to props in JSX frameworks and to named slots in Svelte/Vue. Hydrated islands can be nested inside other islands from the `.astro` template.

A framework component file cannot mix frameworks, and cannot import `.astro` components. Astro-generated children can be passed into a framework component, not the reverse.

## Debugging hydration

1. Confirm the renderer integration is installed.
2. Confirm the import is direct, not through a variable or a dynamic tag.
3. Inspect the built HTML for the island's script.
4. Check the console for hydration errors and mismatches.
5. Check whether the first client render differs from the server output (time, random, `window`).
6. For `client:only`, confirm the data was passed as a prop rather than fetched in the server-only part.
