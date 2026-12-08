# Request path and placement

Load this when you are deciding where a proxy belongs, comparing it with adjacent components, or explaining an existing path.

## The hop model

Describe a request path as an ordered list of hops. For each hop record:

| Field | Why it matters |
|---|---|
| Component | CDN, WAF, load balancer, reverse proxy, mesh sidecar, application, database. |
| Address and port | What actually accepts the connection. |
| Protocol | HTTP/1.1, HTTP/2, HTTP/3, gRPC, WebSocket, TCP passthrough. |
| Encryption | Plaintext, TLS terminated here, TLS originated here, mTLS. |
| Identity | What this hop knows about the peer: IP, certificate, token, nothing. |
| Headers added or removed | `Host`, `X-Forwarded-*`, `Forwarded`, `X-Real-IP`, `Via`, trace IDs. |
| Timeout and limit | Connect, read, write, idle, body size, rate. |
| Failure behavior | What the client sees if this hop fails: 502, 504, reset, retry, queue. |

A useful default path for a small deployment is:

```
client -> TLS-terminating reverse proxy -> application
```

A larger one is:

```
client -> CDN/WAF -> cloud load balancer -> ingress proxy -> mesh sidecar -> application
```

Every added hop is also a failure domain and a place where identity can be lost or forged.

## Placement options

**Edge (public ingress).** The proxy is the first controlled hop. It terminates TLS, applies coarse policy, routes by host and path, and hides origin addresses. It should assume every header from the client is hostile.

**Internal ingress.** The proxy fronts many services inside a cluster or network. Identity may come from the network, mTLS, or an upstream gateway. Trust decisions must be explicit because "internal" is not the same as "trusted".

**Sidecar or per-workload proxy.** One proxy per workload, often part of a service mesh. Good for east-west identity and fine-grained policy; poor fit for shared host routing.

**Egress proxy.** Controls outbound traffic, centralizes egress IPs, or inspects what leaves. A different problem from ingress; do not conflate them.

**Gateway with policy.** The proxy is the enforcement point for authn, authz, rate limits and schema validation. Be careful not to duplicate application policy in a second place with different semantics.

## Is a proxy the right tool?

Use the simplest component that owns the actual problem.

| Problem | Usually the right owner | A proxy is justified when |
|---|---|---|
| Distribute TCP/HTTP across instances | Load balancer or cloud LB | You also need host/path routing, header policy or a shared ingress point. |
| Serve static assets close to users | CDN | You need dynamic routing or origin protection in the same layer. |
| Encrypt service-to-service traffic | Service mesh or mTLS library | You have a small number of services and a single ingress policy is enough. |
| Redirect HTTP to HTTPS for one app | Application framework or platform | Several apps share the listener and the policy. |
| Authenticate users | Application / identity provider | The proxy only enforces a decision made elsewhere, or does coarse gatekeeping. |
| Fix slow DNS or an unreachable host | `networking-diagnostics` | The network path is already proven and the proxy is the misconfigured hop. |
| Cache API responses | Application or dedicated cache | You need edge caching for many clients and can define cache keys safely. |
| Hide origin IPs | CDN or edge proxy | You control the edge and can keep origin egress private. |

Signs a proxy is the wrong tool:

- No one can state the capability it adds beyond "it's standard".
- It duplicates policy that the application already enforces, with different rules.
- It exists only to terminate TLS for one service that can do it itself.
- It adds a trust boundary without an owner for that boundary.
- It is being used to compensate for a broken deployment, DNS record or firewall rule.

## Working with an existing path

1. Read the deployed configuration, not only the repository copy. Included files and environment substitution change behavior.
2. Enumerate listeners with `ss -lntup` on the host (via `linux`) and compare with the config.
3. Send a request through each route and record status, `Location`, `Server`, `Via`, forwarded headers as seen by the origin, and latency.
4. Check the origin's view: what `remote_addr`, scheme and host does the application actually receive?
5. Check the failure path: stop one upstream in a test environment and observe what the client gets.
6. Record the path in a diagram or table and keep it with the change.

## Placement review checklist

- The proxy's job is named and no simpler component would do it.
- Every hop is listed with encryption state and identity.
- The origin is not directly reachable from where it should not be.
- Admin and metrics listeners are not on the public path.
- Timeouts and body limits are consistent across hops.
- The failure mode of each hop is known and acceptable.
- An owner exists for the proxy, its certificates and its config.
