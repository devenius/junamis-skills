# Networking and serialization

Load when choosing or configuring an HTTP client, defining a repository's remote calls, or designing JSON models.

## Client choice

| Need | Prefer | Notes |
|---|---|---|
| A few simple calls | `http` | Small API, `http.Client` for reuse, `MockClient` for tests |
| Interceptors, cancellation, rich errors, uploads | `dio` | Configure `BaseOptions`, `Interceptors`, `CancelToken` |
| gRPC or a generated contract | The project's existing client | Keep transport and model layers separate |
| GraphQL | The project's GraphQL client | Cache and normalized store are separate concerns |

Whichever is installed, verify its version in `pubspec.lock` before using an option. `http` 1.6.0 and `dio` 5.11.1 were current on 2026-12-08; APIs change between majors.

## Client lifecycle

- Create one client per app or per authenticated session, not one per request. Top-level `http.get` helpers create and close a client each call and cannot reuse connections.
- Close the client when its owner is disposed (`http.Client.close`, `dio.close(force: true)`).
- Inject the client into repositories so tests can replace it.

## Timeouts

Every network call needs a bound. Without one, a dead connection can leave a spinner forever.

```dart
final response = await client
    .get(uri, headers: headers)
    .timeout(const Duration(seconds: 15));
```

With `dio`, set `connectTimeout`, `receiveTimeout` and `sendTimeout` in `BaseOptions`. Choose values from the product's tolerance, and treat a timeout as a distinct failure with a retry affordance.

## Status codes and errors

- Check `statusCode`; 2xx is success, 3xx may need redirect or auth handling, 4xx is usually caller action, 5xx is usually retryable.
- Parse an error body defensively; it may be HTML from a proxy.
- Map to a small domain error type (`NetworkFailure`, `AuthFailure`, `ServerFailure`, `ValidationFailure`) at the repository boundary.
- Distinguish offline, DNS, TLS, timeout, cancellation and HTTP error. "Something went wrong" hides the actionable case.
- `dio` wraps failures in `DioException`; inspect `type` (`connectionTimeout`, `badResponse`, `cancel`, ...) rather than string matching.

## Retries

Retry only when the operation is safe to repeat:

- idempotent reads and writes with an idempotency key;
- transient failures: timeout, connection reset, 502/503/504, 429 with `Retry-After`;
- not on 400/401/403/404/422 or on cancellation.

Use capped exponential backoff with jitter, a maximum attempt count, and a total deadline. Retrying a non-idempotent POST can duplicate a payment or an order.

## Authentication

- Send tokens over HTTPS only.
- Refresh with single-flight: the first 401 starts one refresh; other requests await the same future, then retry once. Otherwise a screen with five calls triggers five refreshes and races.
- On refresh failure, clear the session, cancel queued calls and route to sign-in.
- Do not attach the auth header to third-party hosts.
- Store tokens in platform secure storage (`flutter-platform`), never in `shared_preferences` or logs.

## Headers and safety

- Set `Accept`, `Content-Type` and any API version header explicitly.
- Never log `Authorization`, cookies, or bodies that may contain personal data. Redact in interceptors.
- Validate and encode URLs; do not concatenate untrusted path segments. Use `Uri` construction.
- Treat certificate pinning as a deliberate, maintained decision; a stale pin breaks the app. The default platform trust store is the baseline.
- Keep secrets on the server. A mobile binary is not a secret store.

## JSON strategies

**Manual** for a few small models:

```dart
factory User.fromJson(Map<String, Object?> json) => User(
      id: json['id'] as String,
      name: json['name'] as String? ?? 'Unknown',
    );
```

**Generated** with `json_serializable` and `build_runner` for many or evolving models. Annotate with `@JsonSerializable`, run codegen, and commit or regenerate deterministically in CI.

Either way:

- Treat input as untrusted: missing keys, nulls, wrong types, unexpected enum values and huge numbers.
- Use tolerant enum parsing with an `unknown` fallback when the server may add values.
- Parse dates and money explicitly; do not rely on locale defaults. Keep minor units as integers for currency.
- Keep DTOs separate from domain models when wire shape and product shape diverge.
- Decode large payloads off the UI isolate.

## Caching

- HTTP caching (ETag, `If-None-Match`, `Cache-Control`) belongs in the client or a cache interceptor.
- An in-memory cache needs invalidation and a size bound; an unbounded map is a leak.
- Disk cache is a persistence decision: see [Persistence and offline](persistence-and-offline.md). Clear private data on logout.
- Do not cache authenticated responses in a shared location without encryption and user scoping.

## Testing

- `MockClient` from `package:http/testing.dart` returns programmed responses for unit tests.
- Test success, 4xx, 5xx, timeout, malformed JSON and cancellation.
- For integration tests, point at a fake server or a test double, never production traffic.
- Assert that a token is not present in captured logs.
