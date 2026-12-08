# Trust boundaries and forwarding

Load this when deciding which peers may assert client identity, or when an application's view of the client does not match reality.

## The core rule

Any header that describes the client can be forged by the client unless the first trusted hop overwrites it. `X-Forwarded-For`, `X-Forwarded-Proto`, `X-Forwarded-Host`, `X-Real-IP`, `Forwarded` and `X-Forwarded-Port` are all in this class.

The safe pattern is:

1. At the edge, **discard** client-supplied forwarding headers.
2. **Set** them from the connection the proxy actually observed.
3. On each later hop, trust them only from a known peer address, and append rather than replace where the chain matters.
4. The application reads them only because it is behind a hop that guarantees the rule.

If step 1 is missing, steps 2–4 are bypassed by anyone who sends the header directly.

## Chain semantics

`X-Forwarded-For` is a comma-separated list, conventionally `client, proxy1, proxy2`. Proxies commonly append the immediate peer. This creates two classic bugs:

- **Taking the leftmost value as the client.** It is the value the client itself could have supplied. After sanitization at the edge it may be fine, but only if the edge replaced rather than appended.
- **Taking the rightmost value.** It is the nearest proxy, not the client, unless you walk the chain from the right and stop at the first untrusted address.

RFC 7239 `Forwarded` has structured parameters (`for`, `by`, `host`, `proto`) and is easier to reason about, but support is uneven. Many products and apps still read `X-Forwarded-*`. Decide which one is authoritative and make every hop consistent; do not let the app read a header the edge does not maintain.

## Establishing trusted peers

Write down the list of networks from which forwarding headers are accepted. It should be the actual immediate peers, usually a load balancer subnet or localhost, not broad private ranges that also contain clients.

- If the proxy is directly exposed, trust nothing and overwrite everything.
- If a CDN or LB is in front, trust only that provider's published ranges, and keep them updated. A range that contains more than the LB is a bypass.
- In Kubernetes, trust the pod or node network only if workloads cannot spoof source addresses there.
- Never enable an "insecure, always trust" option on a listener reachable by untrusted clients.

## Recursive vs single-hop

With a single trusted hop, replace the header with the observed peer address. With a chain, use a recursive algorithm that walks from the right and stops at the first address outside the trusted set. Products differ: some have a recursive flag, some trust a list, some always append. Confirm the behavior in the installed version rather than assuming.

## What the application may believe

| Header | Safe conclusion after correct handling | Unsafe conclusion |
|---|---|---|
| Client IP | The nearest untrusted address in the chain | "The leftmost value is the user." |
| Scheme | The protocol the edge accepted | "The origin connection is encrypted because the header says https." |
| Host | The original host the client used | "The host header is trustworthy for routing or passwords." |
| Port | The original external port | "The internal port is the same." |
| Certificate identity | The verified client certificate subject | "Any header claiming a user is authenticated." |

## Host header and routing

`Host` is client-controlled unless a hop validates it. Risks include:

- Routing to the wrong virtual host or tenant.
- Cache poisoning when the host is part of a cache key.
- Password-reset and absolute-URL generation using an attacker host.
- Bypassing allowlists that check the URL but not the header.

Mitigate by defining an explicit set of allowed hosts at the edge, rejecting unknown hosts with a default server, and making the application use a configured canonical host for generated links.

## Identity headers from an auth layer

If an auth proxy sets something like `X-Auth-User`, the origin must be unreachable except through that proxy, and the edge must strip the header from direct client requests. Otherwise anyone can claim any user. This is a trust-boundary property, not a header-syntax property.

## Checklist

- Every forwarding header has an owner: who sets it, who strips it, who trusts it.
- The trusted-peer list is narrow, written down and reviewed when topology changes.
- The edge overwrites rather than appends unsanitized values.
- The application's parsing matches the proxy's semantics (leftmost, rightmost, recursive).
- Allowed hosts are explicit and unknown hosts are rejected.
- Identity headers cannot be supplied directly by clients.
- A test from an untrusted address with a forged header shows it being ignored.
