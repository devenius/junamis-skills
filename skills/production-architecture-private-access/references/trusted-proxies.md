# Trusted proxies: architecture decisions

## Decision

Choose **one normalizing edge** and **one trust direction per hop**. The edge is the only hop allowed to derive client identity from a connection; each downstream hop trusts exactly its immediate upstream and nothing else; the admin origin is reachable only through that chain.

Do not add a second normalizer. When a CDN, load balancer, WAF, auth gateway and app proxy each rewrite headers, the trust list becomes the attack surface and no single hop can explain the final value. If an upstream proxy is unavoidable, it is part of the edge and its ranges are explicit.

The mechanics of stripping and setting headers, header hygiene and spoof testing belong to `reverse-proxy-security`. This file records only where the boundaries sit and what each hop may assert.

## Trust-boundary map

| Hop | May assert | Must not assert | Evidence |
|---|---|---|---|
| Operator device / overlay | This device is a member; this route is permitted. | A user, a role, or that the browser is operated by the device owner. | Control-plane policy and a positive/negative reachability test. |
| Edge proxy | The request arrived on this listener from this peer; scheme and host as observed. | A client IP supplied by the request, or any identity header. | Origin-side log of the request the app actually received. |
| Authentication gateway | An authenticated subject and a coarse policy decision for this host. | Application roles, record-level permission, or a client address it did not derive from a trusted peer. | Gateway decision log with subject and source. |
| App proxy / sidecar | The request came from the gateway or edge address. | A different client or user than the one the gateway asserted. | Peer-address check and a single normalized header set. |
| Admin application | The subject is authorized for this action and the action is audited. | That network location implies identity. | Authorization test (allowed and denied) plus audit entries. |
| CDN / load balancer, if present | Edge address ranges and the client address it observed. | Preservation of arbitrary client-supplied values. | Provider configuration and an observed request at origin. |

Each row is a separate boundary. A failure in one must not be compensated for by trusting the next hop more.

## Topology

```text
client
  -> edge proxy            one normalizer
    -> auth gateway        trusts only edge
      -> app proxy         trusts only gateway/edge
        -> admin app       binds to proxy; trusts only that peer
```

Architecture rules that follow from the map:

- The admin app has no route around the proxy and gateway. Bind it to loopback or an internal interface and firewall the rest.
- The gateway has no direct client route.
- Every proxy in the chain, including cloud load balancers and WAFs, is an explicit trust entry; retired ranges are removed.
- The browser and the internal plane never share a header namespace. Identity headers exist only between gateway, proxy and app.
- Trust is a property of the peer address, not of a header value. A header alone never upgrades a hop.

## Identity headers

Forward-auth gateways commonly return a user header that the proxy passes to the app. Architecturally, that is a gateway-to-app assertion: the app trusts it only when the TCP peer is the proxy, the proxy removes any inbound version, and the response never carries it to the browser. Apps reachable directly must not use header-based identity at all. Deployment and policy details are in `authentication-sso-gateway`; proxy-side removal and testing are in `reverse-proxy-security`.

## Failure mapping

| Symptom | Boundary that failed | Architecture response |
|---|---|---|
| App sees an impossible client address | Edge normalized from the wrong source, or a downstream hop re-trusted a header. | Reduce to one normalizer, make upstream ranges explicit, observe the origin request. |
| Gateway rule matches an outsider | Gateway trusted a value the edge did not derive. | Remove the direct client path, trust only edge addresses, review decisions. |
| Identity escalation | A client-settable identity header crossed into the internal plane. | Remove the header at the edge, rotate exposed secrets, audit access. |
| Admin app reachable directly | Origin binding or firewall is incomplete. | Bind to the proxy network, firewall the port, verify from an untrusted address. |
| Redirect loop after login | Scheme or host asserted by a hop differs from the browser's view. | Make the edge the single source of scheme and host; align cookie domain. |

## Verification handoff

At architecture level, require three observed facts before accepting the design: the origin sees the real client address for a legitimate request; a forged header from an untrusted client does not change a gateway decision; and the origin refuses a direct connection that bypasses the chain. Then run the proxy-level header, TLS and spoof tests from `reverse-proxy-security` and the bypass-resistance checks from `authentication-sso-gateway`.

Report any hop you could not inspect. Configuration alone is not evidence that a boundary holds.

See [Sources](sources.md) for versions and URLs checked on 2026-12-09.
