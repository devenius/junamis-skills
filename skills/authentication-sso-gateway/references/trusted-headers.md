# Trusted headers

Load when deciding what the proxy may assert, how identity reaches the app, and how spoofing is prevented.

## Two header directions

1. **Client to Authelia (request headers):** `X-Forwarded-*`. The proxy sets these from the real connection. They are untrusted if a client can influence them.
2. **Authelia to the app (identity headers):** `Remote-User`, `Remote-Groups`, `Remote-Name`, `Remote-Email`. Authelia returns them to the proxy; the proxy injects them into the request to the backend. They must never be returned to the browser.

## Forwarded headers

Authelia's documentation is explicit: `X-Forwarded-*` must come from trusted sources, and proxies/load balancers must remove and replace them when they come from clients. This matters most for access-control `networks` rules, which match the first `X-Forwarded-For` value (falling back to the TCP source). A forged value can hijack a rule and skip a factor.

Rules:

- Exactly one trusted hop sets the headers; the edge strips client values.
- Trust header values only from known proxy addresses/CIDRs.
- If a cloud proxy is in front, make sure it removes client IPs rather than appending them. Cloudflare, for example, appends to an existing `X-Forwarded-For`, so a client can forge the left-most value unless a managed transform removes it.
- If you want to preserve the real client IP through a cloud proxy, trust that proxy's published ranges in your on-premise proxy; otherwise everyone appears to come from the proxy.
- Never let Authelia be reachable directly with client-controlled forwarding headers.

## Identity headers (trusted-header SSO)

The model:

- The app can be configured to trust `Remote-User` and friends.
- The app must be reachable only from the proxy, and must trust only the proxy's TCP source address.
- The proxy must overwrite any client-supplied version of those headers, not pass them through.

The app cannot reliably tell where a header came from; it sees the TCP source of the request, which is the proxy. So:

- Configure the app's trusted-proxy setting with the proxy's address, ideally a static IP.
- Do not trust an entire Docker network: any compromised container on that network could assert identity.
- In Docker, use the proxy's IP on the shared network; `docker inspect` can show it.
- In Kubernetes, the source is likely a pod IP; use a service mesh or equivalent if the network is not trustworthy.

## Why "internal only" is not enough

A header is only as trustworthy as the path that sets it. An internal network with many tenants, a shared Docker network, or a proxy that forwards client headers all break the assumption. Verify with an actual request that the header is overwritten, not merely that a config line exists.

## Test plan

- From the proxy path, log in and confirm the app receives the expected `Remote-User`.
- Send `Remote-User: admin` directly to the app from another container/host: it must be rejected or ignored.
- Send a forged `X-Forwarded-For` to the portal path: the access decision must not change.
- Inspect browser responses: no `Remote-*` headers should reach the client.
