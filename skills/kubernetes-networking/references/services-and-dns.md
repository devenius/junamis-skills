# Services, endpoints, datapath and DNS

## When to load this reference

Load when the question is how a Service is implemented rather than why one request failed: choosing a Service type, diagnosing an empty EndpointSlice, explaining kube-proxy or eBPF behavior, or resolving an inconsistent cluster DNS name.

## Service type selection

| Type | Allocates | Reachable from | Use when | Cost or risk |
|---|---|---|---|---|
| `ClusterIP` (default) | Virtual IP | Inside the cluster | Normal internal service | None beyond the VIP |
| `NodePort` | A port on every node | Node IPs and anything that can reach them | Simple exposure, on-prem, debugging | Exposes every node; port range is limited |
| `LoadBalancer` | Provider load balancer, usually via NodePort | Outside the cluster | Managed cloud exposure | Provider cost, async provisioning, health checks |
| `ExternalName` | No VIP, a CNAME | Inside the cluster | Pointing at an external DNS name | No proxying or policy; client must resolve |
| Headless (`clusterIP: None`) | No VIP | Inside the cluster | StatefulSet identity, client-side discovery | Clients must handle multiple addresses |

`ExternalName` returns a CNAME and does not create endpoints or a data path. Do not use it when you need policy or port mapping.

## Port fields

| Field | Meaning | Common mistake |
|---|---|---|
| `port` | Port the Service exposes | Changed without updating clients |
| `targetPort` | Port or named port on the pod | Mismatch empties or misroutes the slice |
| `nodePort` | Node-level port for NodePort/LoadBalancer | Assuming a fixed port across clusters |
| `protocol` | TCP, UDP or SCTP | UDP service tested with a TCP probe |
| `appProtocol` | Application protocol hint | Treated as enforcement; it is a hint |
| `name` | Required when a Service has multiple ports | Duplicate or missing names rejected |

A named `targetPort` follows the container port name. Renaming the container port without updating the Service breaks routing even though both numbers are unchanged.

## Selectors and EndpointSlices

- A Service with a selector gets controller-managed EndpointSlices. A selectorless Service gets none; you must manage EndpointSlices or use `ExternalName`.
- Slices group endpoints by address family, protocol, port and Service name. Dual-stack Services have at least two slices.
- The default slice size is 100 endpoints, configurable with `--max-endpoints-per-slice` up to 1000.
- Conditions are `ready`, `serving` and `terminating`. `ready` is effectively `serving` and not `terminating`, and is forced true when `publishNotReadyAddresses` is set.
- A manual EndpointSlice for a selectorless Service needs the `kubernetes.io/service-name` label and correct ports. Treat it as configuration that no controller will repair.

### Empty-endpoint decision table

| Check | Result | Action |
|---|---|---|
| Selector matches pod labels | No | Fix the Service selector or the workload labels, not the edge |
| Pods are Ready | No | Fix readiness with `kubernetes-workloads`; do not force readiness |
| `targetPort` matches a container port | No | Correct the name or number |
| Service and pods share a namespace | No | Selectors are namespace-scoped; move or recreate correctly |
| EndpointSlice exists | No | Check the selector and the endpoint slice controller |
| Slice exists but empty | Yes | Read pod conditions, events and the controller logs |

## Datapath modes

| Mode | Mechanism | Notes |
|---|---|---|
| iptables | Rule chains per Service | Large clusters accumulate rules; connection handling is kernel-based |
| IPVS | Virtual server table | Different scheduler and connection table behavior; verify module support |
| nftables | nftables rule sets | Newer mode; confirm it is enabled and supported in the detected version |
| eBPF replacement | CNI or agent programs the datapath | kube-proxy may be absent; policy and observability differ by product |

Discover the mode before reasoning about source address, connection reuse or rule counts. Do not apply iptables assumptions to IPVS, nftables or eBPF.

### Traffic policy fields

| Field | Values | Effect |
|---|---|---|
| `externalTrafficPolicy` | `Cluster`, `Local` | `Local` preserves client source and avoids a second hop, but nodes without a local endpoint drop traffic |
| `internalTrafficPolicy` | `Cluster`, `Local` | `Local` keeps internal traffic on the node; same coverage caveat |
| `sessionAffinity` | `None`, `ClientIP` | Pins a client; can imbalance endpoints and complicate failover |

Load-balancer health checks are provider-defined. A `Local` policy depends on those checks marking nodes without endpoints unhealthy; verify the provider behavior rather than assuming it.

## Cluster DNS

Default pod resolver configuration for a pod in namespace `team-a`:

```text
search team-a.svc.cluster.local svc.cluster.local cluster.local
options ndots:5
```

| Name form | Resolves to |
|---|---|
| `api` | Search-list expansion; first match wins |
| `api.team-a` | Service in `team-a` |
| `api.team-a.svc` | Service in `team-a` |
| `api.team-a.svc.cluster.local` | Fully qualified Service name |
| `<pod-ip-dashes>.<service>.<ns>.svc.cluster.local` | Headless pod A/AAAA record when hostname/subdomain apply |
| `_http._tcp.api.team-a.svc.cluster.local` | SRV record for a named port |

- `ndots:5` means a name with fewer than five dots is tried against the search list first. Short external names can therefore hit cluster domains before the real name.
- Use fully qualified names for cross-namespace dependencies. A short name that works in one namespace can silently resolve to a different Service in another.
- Headless Services return pod addresses directly. The client must choose an address and handle readiness.
- `dnsPolicy: None` with `dnsConfig` replaces the resolver; `ClusterFirstWithHostNet` is needed for host-network pods that should still use cluster DNS.
- CoreDNS forwarding, stub domains, caching and NodeLocal DNSCache change latency and failure behavior. Read the Corefile before changing resolver behavior.

### DNS symptom table

| Symptom | Check | Do not |
|---|---|---|
| NXDOMAIN for a short name | Namespace, search list, Service existence | Add a broad search domain as a fix |
| FQDN works, short name fails | `ndots`, search list, namespace | Rename the Service without checking clients |
| Timeout, not NXDOMAIN | CoreDNS pods, UDP/TCP 53, egress policy | Assume the record is missing |
| Wrong address | Duplicate Service name in another namespace | Flush caches before reading the answer |
| Headless returns many addresses | Endpoint readiness and client behavior | Treat it as a broken load balancer |
| Intermittent resolution | CoreDNS saturation, cache TTL, packet loss | Raise timeouts without measuring |

## Sources

Retrieved 2026-12-08.

- Kubernetes, "Service" — types, ports, headless, traffic policies and load balancers. https://kubernetes.io/docs/concepts/services-networking/service/
- Kubernetes, "EndpointSlices" — API, conditions, sizing and mirroring. https://kubernetes.io/docs/concepts/services-networking/endpoint-slices/
- Kubernetes, "DNS for Services and Pods" — search list, `ndots`, A/AAAA and SRV records. https://kubernetes.io/docs/concepts/services-networking/dns-pod-service/
- Kubernetes, "kube-proxy" reference — mode and configuration fields. https://kubernetes.io/docs/reference/command-line-tools-reference/kube-proxy/
- CoreDNS, "CoreDNS Manual" — Corefile, cache, forward and stub domains. https://coredns.io/manual/
