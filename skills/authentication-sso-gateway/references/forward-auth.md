# Forward auth

Load when wiring Authelia into a reverse proxy and you need the request/response contract rather than the policy.

## The flow

1. A client requests a protected app through the proxy.
2. The proxy sends an auth request to Authelia's authz endpoint for that request, including the original method, URL, host, scheme and client address in headers.
3. Authelia evaluates the session cookie and the access-control rules.
4. Authelia answers:
   - `200 OK` with identity headers when the request may proceed;
   - `401`, `302` or `303` when the user must authenticate or step up;
   - `403 Forbidden` when policy denies it.
5. The proxy either forwards the request (optionally injecting identity headers), redirects the user, or returns the error.

## Required headers

Authelia needs the proxy to describe the original request:

- `X-Forwarded-Proto` - scheme (fallback: TLS socket state)
- `X-Forwarded-Host` - host (fallback: `Host`)
- `X-Forwarded-URI` - path (fallback: request target)
- `X-Forwarded-For` - client address (fallback: TCP source)
- `X-Forwarded-Method` or `X-Original-Method`
- `X-Original-URL` for some authorization implementations

The exact set depends on the proxy integration. Read the proxy's page for its implementation.

## Response semantics

| Status | Meaning | Proxy action |
|---|---|---|
| `200` | Authorized | Forward, optionally with `Remote-*` headers |
| `302` | Redirect to portal (GET/OPTIONS) | Redirect the browser |
| `303` | Redirect (other methods) | Redirect; the original body is not preserved |
| `401` | Unauthenticated, XHR detected | Return or redirect without losing JSON expectations |
| `403` | Denied by policy | Return forbidden; do not forward |

Because a redirect cannot preserve a POST body, step-up rules on non-GET methods can lose form data. Prefer requiring the factor before the form is submitted.

## Minimum proxy contract

- Terminate TLS and pass HTTPS/WSS to protected apps.
- Overwrite forwarding headers from the real connection; never append client values.
- Trust only the address ranges of known proxies.
- Do not expose the Authelia portal or authz endpoint directly to untrusted clients beyond what the proxy forwards.
- Forward `Host` as the client sent it unless the portal URL is configured for the rewrite.
- Keep authz and portal on the same cookie parent domain.

## Testing

- `curl` the protected host without a cookie: expect a redirect.
- Log in through the portal, reuse the cookie: expect success.
- Request a `two_factor` host after only a password: expect a second-factor challenge.
- Request a denied host: expect `403`.
- Send `X-Forwarded-For: 127.0.0.1` from an untrusted client: the decision must not change.

## Common integration mistakes

- Proxy sends `X-Forwarded-Proto: https` while the browser uses HTTP: cookie loops.
- Proxy appends to `X-Forwarded-For` instead of replacing: spoofable network rules.
- Authelia and apps on unrelated domains: the session cookie is never sent.
- Authz endpoint protected by Authelia itself: infinite loop.
- Identity headers forwarded to the browser instead of only to the backend.
- Apps reachable directly around the proxy.
