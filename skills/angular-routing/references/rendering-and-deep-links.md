# Rendering and deep links

## When to load this reference

Load when routes interact with SSR, prerendering, hydration, hosting fallback or navigation accessibility. These features are version- and setup-dependent; always confirm what the project actually has installed.

## Establish the rendering model first

| Question | Where to look |
|---|---|
| Is SSR enabled? | `app.config.server.ts`, `server.ts`, `@angular/ssr` in `package.json`, `outputMode` in `angular.json`. |
| Is the app prerendered or static? | Build output (`dist/.../browser`), prerender config, `app.routes.server.ts` if present. |
| Is route-level render mode supported? | Server route config with `renderMode` values (`Prerender`, `Server`, `Client`) in the installed Angular version. |
| Is hydration on? | `provideClientHydration(...)` in `app.config.ts`; `withEventReplay`, `withHttpTransferCacheOptions`. |
| Where is it hosted? | Node server, static host, CDN, container; fallback and redirect rules. |

If any answer is unknown, state the assumption and give both branches. Do not describe one major's SSR API as universal.

## Per-route rendering strategy

A common split:

- Public marketing pages: prerender (static HTML, fast, cacheable).
- Authenticated dashboard: client-render or server-render per request, never prerendered with user data.
- Error and 404 routes: prerender if static hosting needs them.
- Routes that read the session: server or client, with the same authorization on the API.

Server route configuration (shape varies by version):

```ts
// app.routes.server.ts - verify the API in the installed major
import { RenderMode, ServerRoute } from '@angular/ssr';

export const serverRoutes: ServerRoute[] = [
  { path: '', renderMode: RenderMode.Prerender },
  { path: 'invoices/:invoiceId', renderMode: RenderMode.Server },
  { path: 'dashboard/**', renderMode: RenderMode.Client },
  { path: '**', renderMode: RenderMode.Prerender },
];
```

Parameterized prerendering needs a list of known params; do not prerender user-specific pages.

## SSR-safe guards and resolvers

Guards and resolvers run on the server too when the route is server-rendered.

```ts
import { isPlatformBrowser } from '@angular/common';
import { PLATFORM_ID, inject } from '@angular/core';

export const canUseBrowserFeature: CanActivateFn = () => {
  const platform = inject(PLATFORM_ID);
  if (!isPlatformBrowser(platform)) return true; // decide deliberately
  return inject(FeatureFlag).enabled();
};
```

- `window`, `document`, `localStorage`, `matchMedia` and most browser APIs are absent on the server.
- A guard that redirects based on `localStorage` will behave differently server-side and cause hydration flicker. Prefer a server-readable cookie or render the decision after hydration.
- Resolvers that call the API on the server need absolute URLs and must forward auth cookies. Relative URLs that work in the browser fail on the server.
- Do not let a root singleton accumulate request state. A request-scoped provider or a per-request value is required.

## Hydration

```ts
bootstrapApplication(App, {
  providers: [provideClientHydration(withEventReplay())],
});
```

Hydration reuses server HTML. Mismatches come from content that differs between server and client:

- current time, `Math.random`, locale-dependent formatting without a fixed locale;
- browser-only branches (`@if (isBrowser)`);
- data fetched only on the client that changes the first render;
- invalid HTML nesting that the browser rewrites.

Recovery: render deterministic markup, move browser-only work to `afterNextRender`, and transfer server data with `TransferState` / HTTP transfer cache instead of refetching.

## Deep links and hosting

A client-side router needs the server to return the app shell for unknown paths.

| Host | Fallback |
|---|---|
| nginx | `try_files $uri $uri/ /index.html;` |
| Apache | `.htaccess` rewrite to `index.html` |
| Netlify | `_redirects`: `/* /index.html 200` |
| Vercel | rewrite `/(.*)` to `/index.html` (unless using SSR) |
| S3/CloudFront | error document `index.html` with 200/404 handling |
| Node SSR | server renders the route; unmatched paths return the 404 route |

Also:

- `<base href="/">` must match the deployed sub-path; a wrong base breaks lazy chunks and assets.
- Do not redirect every path to `index.html` with a 200 for real URLs if SEO matters; use SSR or prerender for public pages.
- Asset paths and API base URLs must be absolute or correctly based where SSR is used.
- A wildcard Angular route renders the 404 component only after the app shell loaded; it is not a hosting fallback.

## Accessibility across navigation

Do the following on `NavigationEnd`, not on initial load only:

```ts
this.router.events.pipe(
  filter((e): e is NavigationEnd => e instanceof NavigationEnd),
  takeUntilDestroyed(),
).subscribe(() => {
  this.title.update();          // document title from the route
  this.focusMainHeading();      // move focus so screen readers announce the new page
  this.liveRegion.announce(this.title.current());
});
```

- Keep one `<h1>` per route and a skip link to `#main`.
- Restore scroll deliberately: `withInMemoryScrolling({ scrollPositionRestoration: 'enabled' })` for new pages, but preserve position when returning via back/forward.
- Announce client-side navigation in an `aria-live="polite"` region.
- Modal or auxiliary routes must trap focus and return it on close.

## Migration notes

- `RouterModule.forRoot` → `provideRouter` when moving to standalone; behavior options map to `with*` features.
- `CanLoad` → `CanMatch` (`CanLoad` is deprecated and only applies to `loadChildren`).
- Class guards → functional guards; keep the same injectable services.
- Pre-19 server route setup → the current server route config; verify in the installed docs before rewriting.

## Verification

- Build SSR/prerender and inspect the emitted HTML for the target route.
- Load a nested deep link directly (not via in-app navigation) and refresh it.
- Compare server HTML with hydrated DOM; watch for hydration warnings.
- Toggle the browser-only feature on a slow connection to observe flicker.
- Run an accessibility check (roles, focus, live region) after navigation.
