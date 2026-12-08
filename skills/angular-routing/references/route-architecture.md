# Route architecture

## When to load this reference

Load when designing or reviewing the route tree: parent/child boundaries, lazy loading, guard and resolver choice, route-level providers, named outlets or data passing. For rendering and hosting see [rendering and deep links](rendering-and-deep-links.md).

## Route tree template

```ts
// app.routes.ts
import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./home/home-page').then(m => m.HomePage),
    title: 'Home',
  },
  {
    path: 'account',
    canMatch: [canMatchSignedIn],
    loadChildren: () => import('./account/account.routes').then(m => m.ACCOUNT_ROUTES),
  },
  {
    path: 'admin',
    canMatch: [canMatchAdmin],          // does not download the chunk when false
    loadChildren: () => import('./admin/admin.routes').then(m => m.ADMIN_ROUTES),
    providers: [AdminScopedStore],      // route-scoped, destroyed with the route
  },
  {
    path: 'invoices/:invoiceId',
    loadComponent: () => import('./invoices/invoice-detail').then(m => m.InvoiceDetailPage),
    resolve: { invoice: invoiceResolver },
    title: invoiceTitle,
  },
  { path: 'login', loadComponent: () => import('./auth/login').then(m => m.LoginPage) },
  { path: 'forbidden', loadComponent: () => import('./errors/forbidden').then(m => m.ForbiddenPage) },
  { path: '**', loadComponent: () => import('./errors/not-found').then(m => m.NotFoundPage) },
];
```

```ts
// app.config.ts
import { ApplicationConfig } from '@angular/core';
import { provideRouter, withComponentInputBinding, withInMemoryScrolling, withPreloading, PreloadAllModules } from '@angular/router';

export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter(
      routes,
      withComponentInputBinding(),         // params/data/resolve flow into inputs
      withInMemoryScrolling({ scrollPositionRestoration: 'enabled', anchorScrolling: 'enabled' }),
      withPreloading(PreloadAllModules),    // reconsider per app size
    ),
  ],
};
```

Version note: `provideRouter` and the `with*` features belong to the standalone router API. Older NgModule apps use `RouterModule.forRoot(routes, { ... })` with the equivalent options object; confirm which exists in the installed major.

## Parent and child boundaries

- A **componentless** parent (`{ path: 'account', children: [...] }` with no component) groups routes, providers and guards without adding markup.
- A parent with a component must render a `<router-outlet>` for its children.
- An **empty-path** child is the default for its parent; use `pathMatch: 'full'` when it must not match everything.
- Match order is declaration order. Specific paths first, wildcard last.

## Lazy loading decision table

| Situation | Use | Reason |
|---|---|---|
| One page in a large feature | `loadComponent` | Smallest split; page loads on demand. |
| A whole feature area with shared routes/services | `loadChildren` returning `Routes` | One chunk for the group; child providers shared. |
| A route that must not even download without permission | `CanMatch` guard | Prevented before the lazy chunk is requested. |
| A large rarely visited admin area | Lazy, not preloaded | Avoids cost for most users. |
| A critical above-the-fold route | Eager or preloaded | Lazy here adds a request waterfall. |
| Many tiny components | Keep together | Over-splitting hurts caching and increases round trips. |

Preloading strategies: `NoPreloading` (default), `PreloadAllModules`, or a custom `PreloadingStrategy` that checks route `data` to preload only what the user may need. Measure before enabling eager preloading of a large bundle.

## Guards

Functional guards inject their dependencies inside the function.

```ts
export const canActivateSignedIn: CanActivateFn = (_route, state) => {
  const session = inject(SessionService);
  const router = inject(Router);
  return session.isSignedIn() ? true : router.parseUrl(`/login?returnTo=${encodeURIComponent(state.url)}`);
};

export const canMatchAdmin: CanMatchFn = () => {
  const session = inject(SessionService);
  return session.hasRole('admin');       // boolean here; a UrlTree also works
};

export const unsavedChanges: CanDeactivateFn<{ isDirty: () => boolean }> = component =>
  !component.isDirty() || inject(ConfirmDialog).ask('Discard changes?');
```

| Guard | Runs | Use for | Do not use for |
|---|---|---|---|
| `CanMatch` | Before loading the route/chunk | Feature availability, conditional lazy loading | Post-load data checks |
| `CanActivate` | Before activating a route | Sign-in UX, role-based screen access | Authorization of data |
| `CanActivateChild` | For child activations | Shared checks on a subtree | Per-child differing rules |
| `CanDeactivate` | Leaving a route | Unsaved changes, in-progress uploads | Blocking back/forward forever |
| `Resolve` | Before activation completes | Required data, page title data | Optional or slow requests |

Guard return types: `boolean | UrlTree | Observable<...> | Promise<...>`. Redirect with a `UrlTree`; do not call `router.navigate` and also return `true`.

Ordering for a navigation: `CanMatch` → `CanDeactivate` (leaving)/`CanActivateChild` → `CanActivate` → resolvers → activation. Guards run top-down for activation and bottom-up for deactivation.

## Resolvers and route data

```ts
export const invoiceResolver: ResolveFn<Invoice | null> = route => {
  const id = route.paramMap.get('invoiceId')!;
  return inject(InvoiceService).get(id).pipe(
    catchError(() => of(null)),         // decide: fail navigation or render an error state
  );
};
```

- Static `data` is for titles, breadcrumbs, breadcrumb labels and feature flags.
- A resolver owns required data; the component must not fetch it again.
- A resolver that blocks navigation on a slow optional request makes the app feel broken. Resolve only what the first paint needs.
- Navigation is canceled if a resolver errors, unless the resolver catches. Decide deliberately and render an error route or state.
- With `withComponentInputBinding`, `:param`, `data` and `resolve` keys can bind directly to `input()` properties. This updates on param change without a subscription.

## Params and query params

```ts
// Reused component: subscribe, do not read the snapshot once.
private readonly route = inject(ActivatedRoute);
readonly invoiceId$ = this.route.paramMap.pipe(
  map(params => params.get('invoiceId')!),
  distinctUntilChanged(),
);
```

- `snapshot` is fine for one-shot reads on a route that is never reused; it is wrong for `/invoices/:id` → `/invoices/:other`.
- `queryParamMap` returns strings; repeat keys (`?tag=a&tag=b`) arrive as multiple values with `getAll`. Apply defaults and validate.
- Keep filter state in the URL when it should survive reload or sharing; use `replaceUrl` for transient updates so back does not walk every keystroke.
- Avoid keeping the same value in both the URL and component state without one owner.

## Navigation APIs

- Template: `routerLink`, `routerLinkActive`, `routerLinkActiveOptions`.
- Programmatic: `router.navigate(['/invoices', id], { relativeTo: route, queryParams, replaceUrl })`; `navigateByUrl` takes a full `UrlTree`/string.
- Read `router.events`: `NavigationStart`, `NavigationEnd`, `NavigationCancel` (with `reason`), `NavigationError`.
- `router.getCurrentNavigation()?.extras.state` (or `history.state`) is a one-shot channel for data passed to a navigation; it does not survive a reload.

## Route-level providers

```ts
{
  path: 'checkout',
  loadChildren: () => import('./checkout/checkout.routes').then(m => m.CHECKOUT_ROUTES),
  providers: [CheckoutStore],   // one instance per activated route, not a root singleton
}
```

Use route-scoped providers for feature state that must reset when the user leaves. Do not expect two sibling routes to share it. Under SSR, never let a root singleton hold per-request or per-user state.

## Named outlets (auxiliary routes)

```ts
{ path: 'compose', outlet: 'aside', loadComponent: () => import('./compose').then(m => m.Compose) },
```

```html
<router-outlet name="aside" />
<a [routerLink]="[{ outlets: { aside: ['compose'] } }]">Compose</a>
```

Named outlets let a panel or modal have its own addressable URL. They complicate deep links, SSR and deactivation; use them when the state must be shareable, otherwise local UI state is simpler.

## Titles, metadata and breadcrumbs

- Set `title` on routes or a route `data` label; a custom `TitleStrategy` centralizes `AppName · Page`.
- Breadcrumbs derive from the activated route chain's `data`, not from URL splitting.
- Meta and canonical tags belong in a navigation-aware service, and must be SSR-safe.

## Checklist before leaving design

- [ ] URL → route → component → data source is written down.
- [ ] Each lazy boundary has a reason and a preloading decision.
- [ ] Each guard is labeled UX or authorization, with the API boundary named.
- [ ] Resolver versus component fetch is chosen once.
- [ ] Param-change behavior is designed, not accidental.
- [ ] Route-scoped providers are listed with their reset point.
- [ ] Redirect targets exist and cannot loop.
- [ ] 403, 404 and error routes are defined.
