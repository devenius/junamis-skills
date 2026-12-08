# Route configuration

Three configuration styles share one matching model. Know which one the project uses before editing.

## Declarative: component routes

```tsx
<BrowserRouter>
  <Routes>
    <Route path="/" element={<Root />}>
      <Route index element={<Home />} />
      <Route element={<AuthLayout />}>
        <Route path="login" element={<Login />} />
        <Route path="register" element={<Register />} />
      </Route>
      <Route path="concerts">
        <Route index element={<ConcertsHome />} />
        <Route path=":city" element={<City />} />
        <Route path="trending" element={<Trending />} />
      </Route>
    </Route>
  </Routes>
</BrowserRouter>
```

- A route without `path` is a layout: it nests children without adding a URL segment.
- `index` renders at the parent URL and cannot have children.
- `<Routes>` is a matching boundary; nested `<Routes>` are allowed but data APIs do not participate.
- Component routes do not get loaders, actions, code splitting or route-module features.

## Data: route objects

```ts
const router = createBrowserRouter([
  {
    path: "/",
    Component: Root,
    loader: rootLoader,
    ErrorBoundary: RootError,
    children: [
      { index: true, Component: Home },
      {
        path: "projects/:projectId",
        Component: Project,
        loader: projectLoader,
        action: projectAction,
        ErrorBoundary: ProjectError,
        children: [{ path: "edit", Component: EditProject }],
      },
    ],
  },
]);
```

Properties worth knowing: `path`, `index`, `children`, `Component`/`element`, `loader`, `action`, `ErrorBoundary`/`errorElement`, `HydrateFallback`/`hydrateFallbackElement`, `lazy`, `handle`, `shouldRevalidate`, `middleware`. Prefer the capitalized object fields (`Component`, `ErrorBoundary`) in new code; the element forms remain for JSX-heavy trees.

## Framework: `routes.ts` and route modules

```ts
import { type RouteConfig, index, layout, prefix, route } from "@react-router/dev/routes";

export default [
  index("./home.tsx"),
  route("about", "./about.tsx"),
  layout("./auth/layout.tsx", [
    route("login", "./auth/login.tsx"),
    route("register", "./auth/register.tsx"),
  ]),
  ...prefix("concerts", [
    index("./concerts/home.tsx"),
    route(":city", "./concerts/city.tsx"),
    route("trending", "./concerts/trending.tsx"),
  ]),
] satisfies RouteConfig;
```

- `layout` adds nesting without a URL segment.
- `prefix` only rewrites child paths; it does not add a route.
- Every route nests under `app/root.tsx`.
- File-system conventions are available through `@react-router/fs-routes` and can be mixed with explicit routes.
- Route modules export `default` (component), `loader`, `clientLoader`, `action`, `clientAction`, `ErrorBoundary`, `HydrateFallback`, `headers`, `meta`, `links`, `handle`, `shouldRevalidate`, `middleware`, `clientMiddleware`.

## Path syntax

| Syntax | Meaning | Example |
|---|---|---|
| `:param` | Required dynamic segment | `teams/:teamId` |
| `:param?` | Optional segment | `:lang?/categories` |
| `*` | Splat, remainder in `params["*"]` | `files/*` |
| `edit?` | Optional static segment | `users/:userId/edit?` |

Keep dynamic segment names unique in one path; later values overwrite earlier ones in the params object.

## Converting component routes

1. Draw the existing `<Routes>` tree and list each URL it owns.
2. Create the route objects or `routes.ts` entries with the same URLs; move layout routes to pathless layouts.
3. Move data fetching from components into loaders one route at a time.
4. Keep a catch-all that renders the legacy tree while migrating.
5. Delete the bridge route only when every URL is owned by the new tree and direct entry is verified.

See `react-router-migration` when this conversion is the whole task.

## Anti-patterns

- A `path` on an index route.
- Two sibling routes that match the same URL without an explicit precedence decision.
- A parent route whose only job is to render `<Outlet />` but which also fetches all child data.
- A splat route used as a hosting fallback instead of configuring the server.
- Copying a route module's loader into a component `useEffect` "to be safe".
