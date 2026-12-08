# Layouts and pages

## When to load this reference

Load when building or restructuring the UI hierarchy of a SvelteKit route: nested layouts, page composition, shared chrome, or deciding where a piece of markup and its data belong.

## The hierarchy

```text
src/routes/
  +layout.svelte          root shell (html head is in app.html)
  +layout.server.js       session / shared server data (runs on the server)
  +layout.js             shared universal data and options
  (app)/
    +layout.svelte        authenticated shell
    +layout.server.js     auth-related data for this group
    dashboard/
      +page.svelte        page UI
      +page.server.js     page load + actions
      +error.svelte       boundary for this subtree
  (marketing)/
    +layout.svelte
    +page.svelte
```

A layout renders its child through the Svelte 5 snippet:

```svelte
<script lang="ts">
  import type { LayoutProps } from './$types';
  let { data, children }: LayoutProps = $props();
</script>

<nav>...</nav>
<main>{@render children()}</main>
```

Legacy components use `<slot />` instead. Check the component's syntax generation; do not mix `{@render children()}` and slots in one component.

## Data merging

- Layout and page `load` results merge into the page's `data`. A page key overrides a layout key of the same name.
- `+layout.server.js` data is available to universal page loads through `await parent()`.
- Layout and page loads run concurrently by default. A child that needs the parent's result must call `await parent()`, which also makes it rerun when the parent does.
- `data` is serialized across the server/client boundary. Return plain, JSON-safe values; dates, maps and class instances need explicit handling.

## Where should this live?

| Concern | Put it in | Reason |
|---|---|---|
| Header, footer, theme, session display | Root layout | Shared by every route |
| Authenticated chrome and redirect | `(app)/+layout.server.js` plus a `handle` guard | Layouts alone do not run on every client navigation |
| Breadcrumbs from the current route | Layout reading `page.url` | Derived from URL, not stored |
| Page-specific fetch | `+page.server.js` | Avoids putting page data in every layout |
| Form that mutates one page | `+page.server.js` actions | Colocated and typed by `$types` |
| Error UI for a subtree | Nearest `+error.svelte` | Boundary follows the tree |

## Rules of thumb

- One layout, one concern. A layout that fetches unrelated data for every child is a performance and coupling problem.
- Prefer composition in `+page.svelte` over growing a root layout.
- Keep layouts resilient: an error thrown in a layout is caught by the parent boundary, not its own.
- Do not duplicate the same data in a layout and a page; choose the narrowest owner.
- Route groups change organization, not URLs. Use them to give sections different layouts without changing paths.
- Test the layout at its deepest child, not only at the root.

## Review checklist

- [ ] Each `load` has a clear owner and runs where its data is needed.
- [ ] No layout performs per-user authorization without a `handle` guard or per-load check.
- [ ] `data` types come from `$types` and are not re-declared by hand.
- [ ] No value is stored twice (layout data plus store, page data plus URL).
- [ ] The error boundary is at the right level.
- [ ] The page renders on the server and hydrates without a mismatch.
