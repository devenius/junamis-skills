# Discovery

Establish the stack before naming an API. React Router spans three modes and three live majors, and the same import can mean different things in each.

## What to read

| Area | Command or file | What to record |
|---|---|---|
| Packages | `node -p "require('react-router/package.json').version"` | Installed `react-router` version. Do the same for `react-dom` and `@react-router/dev`. |
| Duplicates | `pnpm why react-router react-router-dom` (or npm/yarn equivalent) | Two copies, a stale `react-router-dom`, or a nested adapter pinning an older major. |
| React | `node -p "require('react/package.json').version"` | React and React DOM majors. v8 needs 19.2.7+; v7 needs 18+. |
| Mode | Entry file | `<BrowserRouter>`/`<Routes>` = declarative; `createBrowserRouter`/`<RouterProvider>` = data; `routes.ts` + Vite plugin = framework. |
| Route config | `app/routes.ts`, `app/root.tsx`, route files | Route tree, index/layout/splat routes, file-system routes, component routes. |
| Rendering | `react-router.config.ts`, `entry.server.tsx`, `entry.client.tsx` | `ssr` value, `prerender`, `HydratedRouter`, `ServerRouter`, `HydrateFallback`. |
| Data | Route exports | `loader`, `clientLoader`, `action`, `clientAction`, `middleware`, `shouldRevalidate`. |
| Types | `tsconfig.json`, `.react-router/types` | `rootDirs`, `react-router typegen`, `Route` imports, type-safe `href`. |
| Hosting | Adapter package, deploy config | Node/Express, Cloudflare, Architect, static file server, SPA fallback rules. |
| Gates | `package.json` scripts, CI | The exact typecheck, lint, test and build commands. |

## Mode detection

```tsx
// Declarative: no data APIs
<BrowserRouter>
  <Routes>
    <Route path="/" element={<Home />} />
  </Routes>
</BrowserRouter>
```

```tsx
// Data: route objects and a data router
const router = createBrowserRouter([
  { path: "/", Component: Root, loader: rootLoader, children: [...] },
]);
createRoot(el).render(<RouterProvider router={router} />);
```

```ts
// Framework: Vite plugin owns the app
// app/routes.ts
export default [index("./home.tsx"), route("products/:pid", "./product.tsx")];
```

A project can contain more than one during adoption. Treat the file that owns the URL as authoritative for that URL and say which tree you are changing.

## Version signals

| Signal | Meaning |
|---|---|
| `react-router-dom` in dependencies | v6 or earlier, or an incomplete v7 migration. v8 removed it. |
| `json()` or `defer()` imports | v6-era data APIs; deprecated in v7 in favor of plain objects. |
| `future.v7_*` flags | Still on v6, preparing for v7. |
| `future.v8_*` flags | Still on v7, preparing for v8. |
| `@react-router/dev` and `routes.ts` | Framework mode, v7 or v8. |
| `HydratedRouter` from `react-router/dom` | Framework-mode client entry (v7/v8). |
| `.react-router/types` and `Route` imports | Framework-mode type generation. |

## Constraints to capture

- Deployment target and whether it can run a server.
- Whether the app already streams or prerenders.
- Auth/session mechanism and where it is enforced.
- The last known-good major and any pinned React version.
- The observable acceptance criterion: a URL that must work, a hydration warning that must disappear, a checkout flow that must survive an upgrade.

## When evidence is missing

If the version, mode or rendering target cannot be determined, report what is missing and which decision it blocks. Do not fill the gap with "latest React Router". The docs describe the current major; the project may not run it.
