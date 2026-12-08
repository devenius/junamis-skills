# Routing rules and rewrites

Load this when host or path matching is ambiguous, a rewrite surprises you, or two routes overlap.

## Matching order is the specification

Every proxy has a precedence algorithm. If you do not know it, you are guessing. Record the algorithm for the installed product and test the overlaps.

### nginx

`server_name` selection, in order (nginx documentation, "Server names"):

1. Exact name.
2. Longest wildcard starting with `*` (for example `*.example.com`).
3. Longest wildcard ending with `*` (for example `mail.*`).
4. First matching regular expression, in configuration order.
5. `default_server` for the listener if nothing matches.

`location` selection:

1. Exact match with `=`.
2. Longest prefix match is remembered.
3. If the longest prefix has `^~`, regex locations are skipped.
4. Otherwise regular expressions (`~`, `~*`) are tried in configuration order; the first match wins.
5. If no regex matches, the remembered prefix is used.

Consequences: a regex can beat a longer prefix; `^~` exists to prevent that; exact matches always win. Write a test for each overlapping pair.

### Caddy

Caddy routes are matchers combined in a route. Within a directive line, multiple matcher tokens are alternatives (OR); separate matcher lines or named matchers are combined (AND). Caddyfile directive order is defined by the adapter, not by the order you write them, so a `handle` or `route` block may be needed to force order. Validate the adapted JSON with `caddy adapt` to see the real route order.

### Traefik

Routers attach to entry points and match rules. By default, priority equals the length of the rule string; the longest rule wins. `priority` can be set explicitly, and `0` means "use the default". A `Host` matcher with a wildcard has a lower default priority than the exact host it covers. Confirm the current rule syntax (v3 is the default in Traefik 3.x; v2 syntax is deprecated).

## Rewrites and path semantics

A rewrite is a contract: for input path `P`, the backend receives `P'`. Write the contract as a table and test both slash variants.

### nginx `proxy_pass`

- With a URI part (for example `proxy_pass http://app/;`), the part of the request URI that matched the `location` is replaced by the URI in `proxy_pass`.
- Without a URI part (for example `proxy_pass http://app;`), the full normalized request URI is passed unchanged.
- In a regex or named location, a `proxy_pass` URI is ambiguous; pass without a URI and rewrite explicitly with `rewrite` if needed.

The classic bug: `location /api/ { proxy_pass http://app/; }` strips `/api/`, while `proxy_pass http://app;` preserves it. Decide which the backend expects and test both.

### Other products

- Caddy: `rewrite` changes the URI before handlers; `reverse_proxy` also has a `rewrite` option scoped to that handler. Upstream addresses cannot contain paths.
- Traefik: path modifiers are middlewares (`StripPrefix`, `ReplacePath`, `AddPrefix`). They run in the middleware chain, so order matters.

## Redirects

- Redirect from HTTP to HTTPS at exactly one hop.
- Use a relative `Location` or the canonical external scheme and host; a redirect built from an untrusted `Host` can send users to an attacker.
- Test a request with a query string and a deep path; redirects that drop the path are a common regression.
- Avoid redirecting a health check or an API client that does not follow redirects.

## Header-based routing

Routing on headers (`Header`, `HeaderRegexp` in Traefik; `header` matcher in Caddy; `map` plus variables in nginx) is powerful and easy to bypass if the header is client-controlled. Use it for version negotiation or internal traffic only when the client cannot forge the value in a way that matters. For identity, combine it with the trust rules in `reverse-proxy-security`.

## Encoded characters and normalization

Proxy and backend may disagree about `%2F`, `..`, repeated slashes or case. This can turn a route-based allowlist into a bypass. Decide who normalizes, reject ambiguous paths at the edge, and test:

```
/static/../admin
/static/%2e%2e/admin
/admin%2f..
//admin
```

Use an allowlist of expected path shapes rather than a denylist of tricks.

## Route review checklist

- The precedence algorithm is named and tested for every overlapping pair.
- Each route's rewrite contract is written and verified in the backend log.
- The default or catch-all route does not expose an unintended service.
- Redirects preserve path and query and use a canonical host.
- Header-based routes cannot be forged into privilege.
- Encoded and normalized paths behave the same at proxy and backend.
- Each route has an owner and a test request.
