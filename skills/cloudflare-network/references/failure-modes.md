# Failure modes

## When to load this reference

Load when traffic is failing, slow or exposed and you need to decide which edge layer is responsible and whether to roll back first.

## Triage order

DNS -> TLS -> redirect -> WAF/rate limit -> cache -> origin (tunnel, load balancer, server).

At each layer, ask: does the evidence show the request reaching this layer, and what does it return? Do not change two layers at once.

## DNS and proxy

- **Wrong address:** stale A/AAAA, wildcard shadowing, or a leftover record from another provider.
- **Origin exposed:** a DNS-only record or leaked IP bypasses the edge.
- **Proxy not applied:** only A/AAAA/CNAME can be proxied, and all records on a name follow the proxied state.
- **Recovery:** export records, fix one at a time, re-resolve, and remember resolver caching.

## TLS

- **Redirect loop:** origin also redirects while the edge talks HTTP to it.
- **Origin leg unencrypted:** a permissive mode. Fix the origin certificate and use a strict mode.
- **Expired certificate:** the edge certificate and the origin certificate are different things; check both.
- **Mixed content:** the page is HTTPS but resources are HTTP.

## WAF and rate limiting

- **Legitimate traffic blocked:** read the matching rule and the event fields, then narrow the expression.
- **Rate limit false positives:** NAT, shared egress or a counting characteristic that groups unrelated users.
- **No protection despite a rule:** rule order, a skip rule, or traffic bypassing the proxy.
- **Recovery:** log/simulate, adjust, watch Security Events, and keep a documented exception rather than disabling all protection.

## Cache

- **Stale content:** long TTL or a cached error. Purge narrowly and shorten the TTL.
- **Private data cached:** a broad rule cached an authenticated response. Disable the rule first, purge, then redesign.
- **Nothing cached:** cookies, `private`, non-GET, or no matching rule.
- **Purge does not work:** a custom cache key includes headers or cookies. Use tag, prefix or host purge.

## Origin connectivity

- **524:** the origin did not answer in time. Measure the origin; do not only raise the timeout.
- **Tunnel down:** no healthy connector. Check status and logs, restart, then verify the route.
- **Load balancer false failover:** monitor expectations are wrong or a pool is misconfigured.
- **502/503:** origin refused or crashed; compare direct-origin and edge responses.

## Lockout and drift

If a change cuts off access, reverse it before debugging. Keep an out-of-band path. If dashboard state and repository state differ, diff them and decide which is authoritative before the next change.

## Reporting

State the hostname, path, time, evidence command, observed layer and the action taken. Mark anything not verified. Never claim an incident was resolved because one curl succeeded once.
