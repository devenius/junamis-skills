# Provider scopes and lifetimes

## When to load this reference

Load when deciding where a service is provided, why a service exists twice, how an injection token is configured, or how SSR changes lifetime. For HTTP specifics see [HTTP and interceptors](http-and-interceptors.md).

## The scope decision

| Scope | Declared with | Lifetime | Good for | Watch out |
|---|---|---|---|---|
| Root | `@Injectable({ providedIn: 'root' })` or `providers` in `app.config.ts` | One per app; under SSR one per server request context | Stateless services, HTTP clients, app-wide stores | Never hold per-user mutable state in a root field under SSR |
| Route | `providers` on a route or lazy `Routes` | One per activated route instance; destroyed on exit | Feature state that must reset on navigation | Sibling routes do not share it |
| Component | `providers` in `@Component` | One per component instance | Local UI state, per-row editors | Recreated on every `*ngFor` item or route reuse |
| Directive | `providers` in `@Directive` | One per directive instance | Behavior attached to a host | Easy to duplicate unintentionally |
| Request | Server request scope (framework-provided), or an explicit request context | One per request | SSR-safe user/session data | Requires discipline; a root singleton defeats it |

Choose the narrowest scope that still satisfies sharing. Sharing is a requirement, not a default.

## Injecting

```ts
@Injectable({ providedIn: 'root' })
export class InvoiceService {
  private readonly http = inject(HttpClient);
  private readonly config = inject(API_BASE_URL);
}
```

- `inject()` works in field initializers, constructors and factories, inside an injection context. Outside one, use `runInInjectionContext(injector, () => ...)`.
- Constructor injection is equally valid and required in older code or where decorators are not used:
  ```ts
  constructor(private http: HttpClient, @Inject(API_BASE_URL) private baseUrl: string) {}
  ```
- `inject()` cannot be used conditionally or in a loop; call it at the top of the context.

## Injection tokens

```ts
export const API_BASE_URL = new InjectionToken<string>('API_BASE_URL', {
  providedIn: 'root',
  factory: () => '/api',          // never read window here; it breaks SSR
});

export const FEATURE_FLAGS = new InjectionToken<FeatureFlags>('FEATURE_FLAGS');
```

```ts
// app.config.ts
providers: [{ provide: FEATURE_FLAGS, useValue: { newCheckout: true } }]
```

- Prefer typed tokens over string keys; strings collide silently.
- Use `optional: true` (or `inject(TOKEN, { optional: true })`) only when absence is meaningful.
- Multi-providers (`multi: true`) collect values; they are order-sensitive and easy to misread.
- A factory runs in an injection context; keep it pure and platform-safe.
- `useClass`, `useValue`, `useFactory`, `useExisting`: `useExisting` aliases an instance, `useClass` creates a new one.

## Duplicate instances

A service is duplicated when it is provided at more than one injector level and both are injected. Common causes:

- listed in both `app.config.ts` and a route's `providers`;
- a lazy-loaded feature provides a "shared" service that the shell also provides;
- a component re-provides a service the parent already provided;
- `useClass` where `useExisting` was intended.

Debug by injecting an `InjectionToken` that counts instantiations, or by logging in the constructor, and by walking the injector tree from the component upward. Fix by keeping one provider and deleting the others; then test that exactly one instance is created.

## SSR and request isolation

Under server rendering, the application runs in a request-scoped context. A root service is per request, but a mutable field can still be reused within one request and shared across routes in that request. Rules:

- No per-user data in static/module-level variables.
- Prefer passing request context explicitly or through a request-scoped provider.
- Reset caches on logout and after mutations.
- Use `TransferState` to hand server-fetched data to the client instead of refetching.

## Lifecycle and disposal

- `DestroyRef` lets a service register cleanup: `inject(DestroyRef).onDestroy(() => ...)`.
- Subscriptions in a root service do not die with a component; use `takeUntilDestroyed` only where the service itself is destroyed, or tie streams to the consumer.
- Timers, `WebSocket`s and listeners opened by a service must be closed in `ngOnDestroy` or `DestroyRef`.
- A route-scoped service is destroyed on route exit; verify that its state actually resets.

## Checklist

- [ ] Consumer and lifetime are written down.
- [ ] One provider per service unless duplication is deliberate and tested.
- [ ] Config via typed tokens with SSR-safe factories.
- [ ] No per-user state in root singletons under SSR.
- [ ] Cleanup registered for subscriptions, timers and sockets.
