# Routing model

TanStack Start uses TanStack Router for routing. This file covers how the file system becomes a route tree and how to shape it deliberately.

## File conventions

- `__root.tsx` is the root route. It renders the document shell and the `<Outlet />`.
- `index.tsx` matches the exact parent path.
- `about.tsx` matches `/about`.
- `posts.tsx` is a layout for everything under `/posts` when a `posts/` directory also exists.
- `posts/$postId.tsx` adds a dynamic param.
- `files/$.tsx` is a splat route; the value is available as `_splat`.
- `_pathlessLayout.tsx` groups routes under a layout without adding a URL segment.
- `posts_.$postId.edit.tsx` uses the trailing `_` to break out of the `/posts` layout.
- `my-script[.]js.ts` escapes a literal dot.

Directory and flat forms are equivalent and can be mixed. Choose the one that keeps the route readable; do not rewrite a working tree for style alone.

## Route tree

The tree is generated into `routeTree.gen.ts` by the bundler plugin or CLI. Rules:

- Never edit the generated file by hand.
- Rebuild after moving, renaming or adding a route.
- If the tree is stale, restart the dev server or run the generator; delete it only if the tool is known to recreate it.
- Duplicate paths are an error: `users.ts`, `users.index.ts` and `users/index.ts` can collide.

## Layouts

A layout route renders shared UI and can own `beforeLoad`, `loader` and context. Use:

- a **pathless layout** (`_authenticated.tsx`) for guards and shells that do not change the URL;
- a **break-out route** (`login.tsx` under a pathless parent) when one child must escape the layout;
- the **root route** only for the document shell and truly global concerns.

Keep layouts shallow. Every nesting level adds a render boundary and a loader opportunity; deep layouts make pending and error states confusing.

## Params

```tsx
export const Route = createFileRoute('/posts/$postId')({
  params: {
    parse: (raw) => ({ postId: Number(raw.postId) }),
    stringify: (params) => ({ postId: String(params.postId) }),
  },
  loader: ({ params }) => fetchPost(params.postId),
})
```

Parse once at the route boundary. The parsed value is typed for loaders, `beforeLoad` and components.

## Search params

Search params are JSON-first: first-level values stay string-based, non-string primitives are preserved, and nested structures are stored as URL-safe JSON.

```tsx
const productSearch = z.object({
  page: z.number().catch(1),
  sort: z.enum(['newest', 'oldest', 'price']).catch('newest'),
})

export const Route = createFileRoute('/shop/products')({
  validateSearch: productSearch,
})
```

Child routes inherit a parent's validated search. Use `.catch()` for resilient UX and `.default()` when an invalid value should surface an error. With Zod v3 use the adapter; with Zod v4 pass the schema directly (verify against the installed versions).

## Context

`beforeLoad` can return an object that is merged into route context for children and loaders. Use it for injected services and derived session state, not for authorization of private data. Register the router context type in `src/router.tsx` so loaders see it.

## Review questions

- Does every URL-derived value have a validation boundary?
- Is each layout intentional, and does any child need to break out?
- Is the route tree regenerated as part of the build?
- Is there one route file per path?
