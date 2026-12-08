# HTTP and interceptors

## When to load this reference

Load when designing a typed data-access service, configuring `HttpClient`, ordering interceptors, deciding retry/cancellation/cache behavior, or mapping errors. For provider scope see [provider scopes](provider-scopes.md).

## HTTP setup by version

Modern standalone setup:

```ts
import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';

providers: [
  provideHttpClient(
    withFetch(),
    withInterceptors([authInterceptor, correlationIdInterceptor, retryInterceptor, errorInterceptor]),
  ),
]
```

Older or NgModule setup (still correct for that version):

```ts
import { HttpClientModule, HTTP_INTERCEPTORS } from '@angular/common/http';

providers: [
  HttpClientModule,
  { provide: HTTP_INTERCEPTORS, useClass: AuthInterceptor, multi: true },
]
```

Confirm which exists in the installed major. Do not mix `withInterceptors` and DI interceptors without understanding order.

## Typed data-access service

```ts
export interface Invoice { id: string; total: number; status: InvoiceStatus; }
export interface CreateInvoice { customerId: string; lines: InvoiceLine[]; }

@Injectable({ providedIn: 'root' })
export class InvoiceService {
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_BASE_URL);

  list(params: InvoiceQuery): Observable<Invoice[]> {
    return this.http.get<Invoice[]>(`${this.base}/invoices`, { params: toHttpParams(params) })
      .pipe(map(rows => rows.map(toInvoice)), catchError(mapHttpError));
  }

  get(id: string): Observable<Invoice> {
    return this.http.get<InvoiceDto>(`${this.base}/invoices/${id}`)
      .pipe(map(toInvoice), catchError(mapHttpError));
  }

  create(body: CreateInvoice): Observable<Invoice> {
    return this.http.post<InvoiceDto>(`${this.base}/invoices`, body)
      .pipe(map(toInvoice), catchError(mapHttpError));
  }
}
```

- Map transport DTOs to domain types at this boundary; do not leak `HttpResponse` or `HttpErrorResponse` upward.
- Build `HttpParams` explicitly; arrays need repeated keys and booleans need string conversion.
- For uploads use `FormData` and report progress only if the UI needs it.

## Interceptor order

```ts
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const token = inject(AuthSession).accessToken();
  return next(token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req);
};

export const correlationIdInterceptor: HttpInterceptorFn = (req, next) =>
  next(req.clone({ setHeaders: { 'X-Correlation-Id': crypto.randomUUID() } }));

export const retryInterceptor: HttpInterceptorFn = (req, next) =>
  next(req).pipe(retry({ count: 2, delay: (error, n) => idempotentAndTransient(error) ? timer(250 * 2 ** n) : throwError(() => error) }));

export const errorInterceptor: HttpInterceptorFn = (req, next) =>
  next(req).pipe(catchError((err: HttpErrorResponse) => {
    const normalized = normalizeHttpError(err);
    return throwError(() => normalized);
  }));
```

Rules:

- Request interceptors run in array order; responses and errors unwind in reverse. Put header mutation before the request is sent, and error normalization where it sees the final error.
- `req.clone(...)` is required; requests are immutable. Cloning the body can be expensive for large uploads.
- Do not swallow errors. If an interceptor handles a 401 redirect, it must still return a failing observable or a defined fallback.
- Use `HttpContext` tokens to pass per-request flags (for example "skip retry") without abusing headers.

## Retry and idempotency

| Method | Safe to retry blindly? | Guidance |
|---|---|---|
| GET, HEAD, OPTIONS | Yes for transient failures | Retry on 502/503/504 and network errors with backoff. |
| PUT, DELETE | Usually idempotent by contract | Verify the API is truly idempotent. |
| POST, PATCH | No | Retry only with an idempotency key and server support. |

Retry only transient statuses, bound the count, add jittered backoff and cancel on unsubscribe. Never retry 400/401/403/404/409/422.

## Error normalization

```ts
export type AppError =
  | { kind: 'offline' } | { kind: 'timeout' }
  | { kind: 'unauthorized' } | { kind: 'forbidden' } | { kind: 'not-found' }
  | { kind: 'conflict'; message: string }
  | { kind: 'validation'; fields: Record<string, string[]> }
  | { kind: 'server'; correlationId?: string };

export function normalizeHttpError(err: HttpErrorResponse): AppError {
  if (err.status === 0) return { kind: navigator.onLine ? 'timeout' : 'offline' } as AppError;
  switch (err.status) {
    case 401: return { kind: 'unauthorized' };
    case 403: return { kind: 'forbidden' };
    case 404: return { kind: 'not-found' };
    case 409: return { kind: 'conflict', message: safeMessage(err) };
    case 422: return { kind: 'validation', fields: parseFields(err) };
    default:  return { kind: 'server', correlationId: err.headers.get('x-correlation-id') ?? undefined };
  }
}
```

The `navigator` check itself is browser-only; guard it for SSR. Show user-safe text; log the correlation id, never the token or full body.

## Cancellation and concurrency

```ts
readonly invoice$ = this.route.paramMap.pipe(
  map(p => p.get('invoiceId')!),
  distinctUntilChanged(),
  switchMap(id => this.invoices.get(id)),   // cancels the previous request
  takeUntilDestroyed(),
);
```

- `switchMap` for latest-only, `concatMap` for ordered writes, `mergeMap` for independent parallel work, `exhaustMap` to ignore clicks while a request is in flight.
- `takeUntilDestroyed()` in an injection context cleans up with the component/service.
- Deduplicate identical in-flight GETs with `shareReplay({ bufferSize: 1, refCount: true })` carefully; do not cache authorized data indefinitely.

## Caching

- Cache key must include user/tenant and resource identity.
- Invalidate on mutation, logout and route exit.
- Prefer HTTP cache headers for public data and a short-lived in-memory cache for UI state.
- Never cache secrets or privileged responses in a root service under SSR.

## Guards as services

```ts
export const canActivateBilling: CanActivateFn = () => {
  const session = inject(SessionService);
  const router = inject(Router);
  return session.canViewBilling() ? true : router.parseUrl('/upgrade');
};
```

The guard decides UX; the billing API still enforces entitlement. Test the guard's redirect and the API's 403 separately.

## Testing seam

```ts
TestBed.configureTestingModule({
  providers: [provideHttpClient(), provideHttpClientTesting(), { provide: API_BASE_URL, useValue: '/api' }],
});
const http = TestBed.inject(HttpTestingController);
service.list({}).subscribe();
const req = http.expectOne('/api/invoices');
req.flush([{ id: '1', total: 10, status: 'open' }]);
http.verify();   // no outstanding requests
```

Use the real HTTP stack with a testing backend; override only external boundaries. Test error paths by flushing an error response and asserting the normalized error.
