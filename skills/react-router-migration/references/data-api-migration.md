# Data API migration

Two independent conversions:

1. Declarative (`<BrowserRouter>` + `<Routes>`) -> data (`createBrowserRouter` + `<RouterProvider>`).
2. Data -> framework (Vite plugin + route modules + `routes.ts`).

Do them in that order when starting from a component-route app.

## 1. Component routes -> data router

Before:

```tsx
createRoot(el).render(
  <BrowserRouter>
    <Routes>
      <Route path="/" element={<Root />}>
        <Route index element={<Home />} />
        <Route path="projects/:id" element={<Project />} />
      </Route>
    </Routes>
  </BrowserRouter>,
);
```

After:

```tsx
const router = createBrowserRouter([
  {
    path: "/",
    Component: Root,
    loader: rootLoader,
    ErrorBoundary: RootError,
    children: [
      { index: true, Component: Home },
      { path: "projects/:id", Component: Project, loader: projectLoader },
    ],
  },
]);

createRoot(el).render(<RouterProvider router={router} />);
```

Checklist:

- Move the element tree into route objects (`Component`/`element`, `children`, `index`).
- Move data fetching from component effects into loaders, one route at a time.
- Convert mutations to actions or fetchers.
- Add a root `ErrorBoundary` before removing any generic error UI.
- Keep component routes for purely local UI (wizards, modals) - they do not participate in data loading.
- Decide browser vs memory vs hash router: `createBrowserRouter` for real URLs, `createMemoryRouter` in tests.
- Verify direct entry, param changes, forms and a 404.

## 2. Data -> framework

This is the Vite-plugin adoption path (`reactrouter.com/upgrading/router-provider`).

1. **Convert route definitions into route modules.** Export `default` (component), `loader`, `action`, `ErrorBoundary`, and other named exports from each route file.
2. **Create a converter while migrating** (temporary):

   ```ts
   function convert(m: any) {
     const { clientLoader, clientAction, default: Component, ...rest } = m;
     return { ...rest, loader: clientLoader, action: clientAction, Component };
   }
   ```

3. **Lazy-load modules through the converter** in the existing data router.
4. **Install `@react-router/dev` and a runtime adapter** (`@react-router/node` for Node).
5. **Swap the React plugin for `reactRouter()`** in `vite.config.ts`.
6. **Add `react-router.config.ts`** with `appDirectory` and an initial `ssr: false`.
7. **Move the `index.html` shell into `root.tsx`** (`Layout`, `Meta`, `Links`, `Scripts`, `ScrollRestoration`, `Outlet`).
8. **Create `entry.client.tsx`** with `hydrateRoot(document, <HydratedRouter />)`.
9. **Move route definitions to `routes.ts`**, replacing `lazy` with a file reference:

   ```ts
   export default [
     { path: "/", file: "./routes/layout.tsx", children: [
       { index: true, file: "./routes/home.tsx" },
       { path: "projects/:id", file: "./routes/project.tsx" },
     ]},
   ] satisfies RouteConfig;
   ```

10. **Delete the old `RouterProvider`** - the Vite plugin renders its own.
11. **Verify** dev boot, direct URLs, hydration, forms, then enable `ssr: true` and prerender where wanted.

## 3. Framework adoption from `<Routes>`

The component-routes guide (`reactrouter.com/upgrading/component-routes`) differs at the start:

- Keep the existing `<Routes>` tree alive behind a catch-all route module (`route("*?", "catchall.tsx")`) that renders `<App />`.
- Migrate one `<Route>` at a time into `routes.ts` + a route module.
- Remove the catch-all only when every URL is migrated.

## Route object vs route module

| Data route object | Framework route module |
|---|---|
| `Component` | `default` export |
| `loader` | `loader` export |
| `action` | `action` export |
| `ErrorBoundary` | `ErrorBoundary` export |
| `HydrateFallback` | `HydrateFallback` export |
| `lazy` | Route module code splitting (automatic) |
| `handle` | `handle` export |

## Verification at each conversion

- Same URL renders the same content.
- Loader data is visible and typed.
- A missing record hits the intended boundary.
- A form submission revalidates.
- Direct data request is authorized.
- No hydration warning after framework adoption.
- Rollback path is a single revert/deploy.
