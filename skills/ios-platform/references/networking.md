# Networking

Load when designing or debugging URLSession-based networking.

## Request stack

```
Feature model
  → API client (typed endpoints, auth, decoding)
    → URLSession (configuration, transport)
      → URLProtocol / server
```

- Feature models depend on a protocol, not `URLSession.shared`.
- The client owns base URL, headers, auth refresh, decoding and error mapping.
- One place retries; one place logs; one place injects the token.

## Configuration

```swift
let config = URLSessionConfiguration.default
config.timeoutIntervalForRequest = 30
config.timeoutIntervalForResource = 300
config.waitsForConnectivity = true   // default configuration only
config.urlCache = URLCache(memoryCapacity: 16 << 20, diskCapacity: 128 << 20)
let session = URLSession(configuration: config)
```

- `default`: disk cache, credentials in the Keychain, respects connectivity waiting.
- `ephemeral`: memory-only cache, no persistent credentials; use for sensitive flows.
- `background`: transfers continue while the app is suspended; requires a delegate and a bundle identifier; responses arrive via the app delegate.
- Set timeouts explicitly. The default resource timeout is long.

## Request and decode

```swift
struct Endpoint<Response: Decodable>: Sendable {
    let path: String
    let method: String
}

func send<T: Decodable>(_ endpoint: Endpoint<T>, token: String?) async throws -> T {
    var request = URLRequest(url: baseURL.appending(path: endpoint.path))
    request.httpMethod = endpoint.method
    request.setValue("application/json", forHTTPHeaderField: "Accept")
    if let token { request.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization") }
    let (data, response) = try await session.data(for: request)
    guard let http = response as? HTTPURLResponse else { throw APIError.invalidResponse }
    switch http.statusCode {
    case 200..<300: return try decoder.decode(T.self, from: data)
    case 401: throw APIError.unauthorized
    case 429: throw APIError.rateLimited(retryAfter: http.value(forHTTPHeaderField: "Retry-After"))
    default: throw APIError.http(http.statusCode)
    }
}
```

- Check the HTTP status, not just decoding success.
- Map transport errors (offline, timeout, cancelled) and server errors separately.
- Honour `Retry-After` for 429/503.
- Decode dates with an explicit strategy (ISO 8601 or seconds) matching the server.

## Auth and refresh

- Keep tokens in the Keychain, never in the request log.
- Refresh once, not once per concurrent request: serialize refresh (actor) and retry the original requests.
- On refresh failure, sign out deterministically.
- Never retry a 401 forever.

## Retries and idempotency

- Retry only idempotent requests (GET, PUT, DELETE) or requests carrying an idempotency key.
- Exponential backoff with jitter; cap attempts and total time.
- Do not retry 4xx except 408/429.
- Respect cancellation: `Task.checkCancellation()` between attempts.

## Caching

- Use HTTP cache headers (`Cache-Control`, `ETag`, `If-None-Match`) rather than inventing a cache.
- `URLCache` handles standard caching for the session configuration.
- For offline-first features, cache decoded domain data explicitly, with a timestamp and staleness policy.
- Never display stale sensitive data after logout; clear the cache on sign-out.

## ATS

- Prefer HTTPS with modern TLS. App Transport Security blocks cleartext by default.
- If a legacy server forces an exception, scope it to the specific domain and document the removal plan; do not set `NSAllowsArbitraryLoads` globally.
- Certificate pinning: only with a rotation and incident plan. A wrong pin bricks the app for everyone.

## Reachability

`NWPathMonitor` reports path status. It is not a guarantee that a request will succeed. Use it for UI hints and retry triggers, not as a gate that skips the request. Always handle the error from the actual request.

## Testing

- `URLProtocol` subclass to stub responses, errors and delays.
- Test status mapping, decoding failures, retry policy, refresh concurrency and cancellation.
- Contract-test the decoder against real payload fixtures.
- Test on an IPv6-only network (App Review requires full functionality there).
- Do not hit production in tests; use a local server or fixtures.

## Debugging

| Symptom | Check |
|---|---|
| Request never sent | URL construction, ATS exception, invalid TLS. |
| Works in app, fails in extension | Shared container/cookies, background session ownership. |
| 401 loop | Refresh logic, clock skew, token storage. |
| Slow first request | DNS/TLS, `waitsForConnectivity`, main-thread blocking. |
| Background download never completes | Delegate ownership, app relaunch handling, bundle identifier. |
| Data shown after logout | Cache and in-memory store clearing. |

## Verification

```bash
curl -sv <url>                           # server reachability and TLS
xcodebuild test -scheme <scheme> -destination 'platform=iOS Simulator,name=<device>'
```

Record whether the test used a stub, a local server or the real API, and never claim a production endpoint was exercised when it was not.
