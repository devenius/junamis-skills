# Service-layer failure modes

## When to load this reference

Load when a service, provider or interceptor misbehaves and you need a cause, evidence and recovery. For routing symptoms see `angular-routing`.

## Symptom → cause → recovery

### Two instances of the same service

- **Cause:** Provided at multiple injector levels, or `useClass` where `useExisting` was intended.
- **Evidence:** Constructor logs firing twice, two different state snapshots, or a counter token showing two.
- **Recovery:** Inventory providers from component to root; keep one; add a test asserting a single instance.

### Route-scoped service does not reset

- **Cause:** The service is actually provided at root, or the route is not deactivated (child navigation keeps the parent).
- **Recovery:** Move the provider to the route that should own it; verify destruction with a `DestroyRef` log or test.

### SSR cross-request leakage

- **Cause:** Per-user data stored in a module-level or root field that survives, or a cache without a request key.
- **Evidence:** User A's data appears for user B in a server-rendered response.
- **Recovery:** Move state to request scope, key caches by request/user, clear on logout. Treat this as a security bug.

### Auth header missing, duplicated or sent to the wrong host

- **Cause:** Interceptor ordering, registration twice, or attaching credentials to third-party requests.
- **Evidence:** Inspect outgoing requests in a test or devtools.
- **Recovery:** One auth interceptor, correct order, scope the header by URL. Never attach secrets to external hosts.

### Retry duplicates a write

- **Cause:** Blind retry on POST/PATCH/timeout.
- **Recovery:** Retry only idempotent methods and transient statuses; require idempotency keys for writes.

### Error swallowed, UI stuck loading

- **Cause:** An interceptor catches and returns `EMPTY`/`of(null)`, or a subscription never completes.
- **Recovery:** Normalize and rethrow; always resolve the loading state in `finalize`.

### Raw server error or token in the UI/logs

- **Cause:** Passing `HttpErrorResponse` upward or logging the request.
- **Recovery:** Map to a safe domain error; log only a correlation id; redact headers.

### Stale response overwrites newer data

- **Cause:** `mergeMap`/manual subscribe instead of `switchMap`, or no cancellation on navigation.
- **Recovery:** Latest-only operator, `takeUntilDestroyed`, test two rapid navigations.

### Subscription leak

- **Cause:** Manual `subscribe` without teardown; a root service that never completes.
- **Recovery:** `takeUntilDestroyed`, `DestroyRef`, or async pipe / `toSignal` at the edge.

### Guard treated as authorization

- **Cause:** Client-side role check only; API trusts the client.
- **Recovery:** Enforce on the server; keep the guard as UX; add a direct API negative test.

### Config token undefined or reads `window` under SSR

- **Cause:** Missing provider, string token collision, or a factory touching browser globals.
- **Recovery:** Typed token with a platform-safe factory; provide it in `app.config.ts`; handle `optional` explicitly.

### Over-mocking hides a broken integration

- **Cause:** Spying the service under test or its internals.
- **Recovery:** Use `HttpTestingController` at the HTTP boundary; override only external dependencies.

## Stop conditions

- Unknown Angular major or DI style where the API differs.
- Unknown API authorization model.
- A production-only failure that cannot be simulated safely.
- The fix would require editing another owner's files or shared configuration.

Report `blocked` with the missing evidence and the smallest safe next step. Never claim a fix is verified without a test or observed behavior.
