# Traffic path and evidence per hop

## When to load this reference

Load when a cluster connectivity symptom needs an ordered investigation rather than an object edit. Use it to name each hop, decide which evidence proves or disproves that hop, and avoid debugging the edge before the backend path is known good.

## The path model

```text
client
  -> external DNS name
  -> cloud load balancer or public IP (provider-owned)
  -> ingress controller or Gateway data plane
  -> Service virtual IP and port
  -> EndpointSlice address and target port
  -> pod network namespace
  -> container listener
  -> application response
```

Each arrow is owned by a different object. A failure at one hop makes every later hop untestable. Write the path with the actual names before running a command.

## Hop checklist

| Hop | Object | Evidence | Failure looks like |
|---|---|---|---|
| 1. External name | DNS zone and record, provider-owned | Authoritative lookup for the exact hostname and record type | NXDOMAIN, stale address, split-horizon answer |
| 2. Edge address | Load balancer, public IP, provider firewall | Provider status, listener and certificate, target health | Timeout, TLS error, connection refused |
| 3. Edge routing | IngressClass/Ingress or GatewayClass/Gateway/HTTPRoute | Controller logs, object status, class, hostname, path rule | 404, 502, 503, default backend |
| 4. Service | Service object | `type`, `clusterIP`, `ports`, `targetPort`, `selector`, traffic policies | Service exists but nothing listens on the VIP |
| 5. Endpoints | EndpointSlice | `endpoints[].addresses`, `conditions.ready`, ports, address type | Empty slice or only not-ready addresses |
| 6. Pod network | CNI, pod IP, node | Pod IP, node, CNI health, policy counters | Pod-to-pod timeout, asymmetric path |
| 7. Listener | Container process | Container port, bind address, listening socket, logs | Connection refused inside the pod |
| 8. Application | Application | Status code, response body, dependency errors | 5xx after a successful TCP connection |

## Ordering rules

1. Start where the reported failure is observed, then walk backward to the nearest hop whose evidence is already healthy.
2. Never change a later hop to compensate for an earlier one. A broad policy or a new Ingress does not fix an empty endpoint slice.
3. Prove DNS with the same name form the client uses. A `dig` from an operator workstation does not prove the pod's resolver path.
4. Test the Service from a pod in the source namespace before testing the public hostname.
5. If the public path fails while the in-cluster path succeeds, the remaining hops are provider-owned. Hand off with evidence.
6. Record the timestamp and the exact command for every probe.

## Minimum probe set

| Question | Probe | Interpretation |
|---|---|---|
| Does the name resolve from the source pod? | Resolve the FQDN and the short name from inside a pod | NXDOMAIN, timeout and wrong address are different causes |
| Is the Service selector matching? | Compare `spec.selector` with pod labels | One missing or extra label empties the slice |
| Is the target port correct? | Compare `targetPort` with the container port name and number | A name mismatch silently removes endpoints |
| Are endpoints ready? | Read the EndpointSlice conditions and ports | `ready: false` is a readiness or termination issue |
| Does the pod accept the connection? | Connect to the pod IP and target port from another pod | Refused means no listener or wrong bind address |
| Does policy allow it? | Attempt one allowed and one denied connection | A pass on the allowed path does not prove the deny works |
| Does the edge route match? | Send the exact host and path; read controller logs | A default backend or 404 indicates no matching rule |
| Is the certificate right? | Check the served chain for the exact SNI name | Wrong namespace, incomplete chain or wrong host |

## Distinguishing error classes

| Observation | Most likely layer | First check |
|---|---|---|
| NXDOMAIN | DNS name or namespace | Service name, namespace, cluster domain |
| Resolution timeout | DNS path or egress policy | CoreDNS health, UDP/TCP 53 allowance |
| Connection refused | Listener or reject rule | Pod listener, port, policy reject behavior |
| Connection timeout | Drop, route, policy or provider firewall | Policy, CNI, node route, security group |
| 404 from the edge | Host or path rule | Ingress/Gateway hostname and path type |
| 502 from the edge | Backend connection failure | Service port, endpoints, pod listener |
| 503 from the edge | No healthy backend | EndpointSlice readiness and controller health |
| TLS warning | Certificate chain or hostname | Secret namespace, type, SAN coverage |

## Reporting the path

State the path as a table with one row per hop: hop, object, evidence, verdict. Mark unobserved hops `unverified` rather than `ok`. End with the failing hop, the minimal change, the rollback and the provider-owned work that remains.

## Sources

Retrieved 2026-12-08.

- Kubernetes, "Debug Services" — ordered service, endpoint and DNS checks. https://kubernetes.io/docs/tasks/debug/debug-application/debug-service/
- Kubernetes, "Service" — traffic policies, headless behavior and load balancer status. https://kubernetes.io/docs/concepts/services-networking/service/
- Kubernetes, "EndpointSlices" — ready, serving and terminating conditions. https://kubernetes.io/docs/concepts/services-networking/endpoint-slices/
- Kubernetes, "DNS for Services and Pods" — name forms and search behavior. https://kubernetes.io/docs/concepts/services-networking/dns-pod-service/
