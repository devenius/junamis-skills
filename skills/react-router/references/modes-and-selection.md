# Modes and selection

React Router is one package with three additive modes. Choosing a mode is an architecture decision; choosing a child capability is a scope decision. Keep them separate.

## Library vs framework

"Library mode" is not an official mode name. It describes using `react-router` inside an app whose build, server and data layer you own: declarative mode or data mode. "Framework mode" means the React Router Vite plugin owns route modules, code splitting, type generation and the SSR/prerender configuration.

| Question | Library (declarative/data) | Framework (Vite plugin) |
|---|---|---|
| Who owns bundling and server? | You do | React Router dev/serve integration |
| Route config | JSX `<Routes>` or route objects | `app/routes.ts` plus route modules |
| Data APIs | Data mode only | Loaders, actions, middleware, fetchers |
| Type-safe route module API | Manual | Generated from `routes.ts` |
| SPA/SSR/prerender | You assemble it | `ssr` and `prerender` config |
| Best fit | Existing app with its own architecture, or a simple SPA | New apps, Remix successors, teams that want conventions |

Source of truth: the top-level API in the entry file. Do not infer the mode from the presence of a `routes/` folder.

## The three modes

- **Declarative** - `<BrowserRouter>`, `<Routes>`, `<Route>`, `<Link>`, `useNavigate`, `useLocation`. URL to element matching, no loaders, actions, pending states or error boundaries from the router.
- **Data** - `createBrowserRouter` (or `createHashRouter`, `createMemoryRouter`) plus `<RouterProvider>`. Adds `loader`, `action`, `useFetcher`, `useNavigation`, `shouldRevalidate`, route-level `ErrorBoundary`. You still supply bundling and server abstractions.
- **Framework** - Data mode plus the Vite plugin, `routes.ts`, route modules, automatic code splitting, type generation, `HydrateFallback`, and configurable SSR/prerender/SPA. This is the successor to Remix.

## Child selection

| Task | Child | Why |
|---|---|---|
| Design a nested route tree, layouts, params, loaders/actions, error boundaries, redirects, type-safe helpers | `react-router-routing` | Owns the route model and data APIs |
| Choose SPA vs SSR vs prerender, fix hydration, add streaming, design pending UI, split client/server data | `react-router-rendering` | Owns how matched routes become HTML and interactive UI |
| Upgrade v5/v6/v7, convert `<BrowserRouter>` to `createBrowserRouter`, adopt framework mode, move from Remix, change adapters | `react-router-migration` | Owns version and API transitions |
| Broad "our routing is a mess" with no single concern | `react-router` | Discover, then route to a child |

Do not load a child merely because it is related. A v8 app that needs a new nested route loads `react-router-routing`, not migration.

## Cross-domain peers

| Peer | Use when | Keep out when |
|---|---|---|
| `react` / `react-*` | Hook, state, Suspense, component or performance mechanics drive the routing bug | The bug is route matching or loader ordering |
| `frontend` / `frontend-*` | Layout, navigation, forms, feedback, accessibility method | The question is React Router-specific |
| `nextjs` (ready) | The real decision is App Router vs React Router | You are already committed to React Router |
| `tanstack-start` (planned) | Comparing another React meta-framework | No framework choice is being made |
| `typescript` | Generated route types, param unions, loader typing | Trivial annotations |
| `testing` | Test strategy, fixtures, CI | Running an existing router test |
| `authentication-authorization` | Auth crosses loaders/actions/middleware | Only redirect UX is involved |
| `devops-deployment` | Adapter, hosting, SPA fallback, edge runtime | Local route design |

## What the family does not duplicate

The family does not re-teach React hooks, general UI design, authorization theory or deployment. It states the routing adaptation and links to the smallest adjacent skill. It also does not repeat a child's workflow: once the task is clearly routing, rendering or migration, the child takes over.
