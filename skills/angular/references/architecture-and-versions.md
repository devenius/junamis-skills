# Angular architecture and versions

Load this when planning a feature area, choosing an architecture, or planning a migration.

## 1. Record the stack before advising

Run and record, do not remember:

```bash
ng version
node -p "require('@angular/core/package.json').version"
node -p "require('typescript/package.json').version"
node -p "require('rxjs/package.json').version"
```

Then read `package.json`, the lockfile, `angular.json` (or `project.json`), `main.ts`, `app.config.ts`, `app.module.ts` if present, the router config, `server.ts`/`main.server.ts` if present, and two or three comparable features.

Record in the response: Angular major and patch, TypeScript and RxJS versions, standalone or NgModule (or hybrid), zone.js or zoneless, SSR mode, router style, forms style, UI library, test runner.

The compatibility table at `https://angular.dev/reference/versions` is authoritative for the supported TypeScript and RxJS range of each Angular major. Do not upgrade TypeScript independently of Angular.

## 2. Standalone versus NgModule

| Signal | Standalone | NgModule |
|---|---|---|
| `main.ts` | `bootstrapApplication(App, appConfig)` | `platformBrowserDynamic().bootstrapModule(AppModule)` |
| Component decorator | `imports: [...]`, `standalone: true` or the implicit default | declared in `NgModule.declarations` |
| Providers | `ApplicationConfig` in `app.config.ts` | `AppModule.providers`, `importProvidersFrom` |
| Routing | `provideRouter(routes)` | `RouterModule.forRoot(routes)` |
| HTTP | `provideHttpClient()` | `HttpClientModule` |
| Lazy loading | `loadComponent` / `loadChildren` | `loadChildren` returning a module |

Hybrid apps are normal: standalone components can be imported by an NgModule and NgModule exports can be imported by a standalone component. Do not convert the whole app as a side effect of a narrow task.

Migration slice template:

1. Inventory declarations, imports, providers and routes for the feature.
2. Pick one leaf feature with a small public surface.
3. Convert leaf components to standalone; import their dependencies directly.
4. Keep the NgModule as a temporary facade exporting the standalone components so consumers do not break.
5. Move providers to route-level or `app.config.ts` where scope allows.
6. Run the feature's tests and an SSR smoke check.
7. Remove the facade only after all consumers migrate; keep a rollback commit.

## 3. Reactivity model decision

| Situation | Default | Alternative |
|---|---|---|
| Local component state | signal | plain field for non-reactive data |
| Derived state | `computed` | RxJS `map` if already in a stream |
| Event stream with cancellation | RxJS | signal plus explicit handler |
| Template consumption of a stream | `async` pipe or `toSignal` | manual subscription with teardown |
| Side effect outside the graph | `effect` with `onCleanup` | `afterRenderEffect` for DOM |
| Async data with states | `resource` where available | service observable plus state |

The boundary should be explicit: a service may own an RxJS pipeline and expose a signal, or own a signal and expose an observable, but not both write to each other.

## 4. DI and state ownership

| State | Owner | Lifetime |
|---|---|---|
| Server cache | data service / query library | app or route |
| Route filters, pagination | URL / router | route |
| Form being edited | the form model | component/route |
| UI state (open, tab) | component signal | component |
| Session/user | auth service | app, per request on the server |
| Cross-feature client state | store or root service | app |

On the server, a root singleton survives across requests in some setups. Never hold per-user data there.

## 5. SSR and hydration

- Detect `@angular/ssr`, `server.ts`, `main.server.ts`, prerender routes and hydration providers.
- Keep server code free of `window`, `document`, `localStorage` and random ids at initialization.
- Use `isPlatformBrowser` for browser-only work and transfer state for deterministic data.
- Check route-level render modes (server, prerender, client) before recommending a component-level fix.
- Test with an actual SSR render, not only a browser build.

## 6. Verification plan by layer

| Layer | Evidence |
|---|---|
| Types | `npx tsc --noEmit` with strict templates |
| Unit/component | TestBed tests for the contract |
| HTTP/router | integration tests with the real providers |
| SSR | server render smoke check |
| Accessibility | keyboard pass and automated check |
| Build | production build artifact |

Report the exact commands and their results. If a layer does not exist in the project, say so instead of inventing it.
