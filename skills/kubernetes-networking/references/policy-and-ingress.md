# NetworkPolicy, CNI enforcement, Ingress, Gateway API and edge TLS

## When to load this reference

Load when you are designing or reviewing namespace isolation, checking whether a CNI actually enforces policy, choosing between Ingress and Gateway API, or diagnosing an edge route, hostname or certificate. It supplies the semantics and the pre-apply checklist; the user applies the objects.

## NetworkPolicy semantics

- With no policy selecting a pod, that pod is non-isolated: all ingress and egress is allowed.
- A pod becomes isolated for a direction when any policy selects it and lists that direction in `policyTypes`.
- Once isolated, only the union of allowed rules in that direction is permitted. Rules are additive; order does not matter and there is no deny rule.
- A connection needs the source's egress policy and the destination's ingress policy to allow it. Either side can block.
- Reply traffic for an allowed connection is implicitly allowed.
- `policyTypes` defaults to `Ingress`, plus `Egress` when egress rules are present. Set it explicitly to avoid ambiguity.
- Selectors: `podSelector` in the policy's own namespace, `namespaceSelector` for whole namespaces, both together for pods in named namespaces, `ipBlock` for external CIDRs.
- `ipBlock` is for cluster-external addresses; pod IPs are ephemeral and unsuitable for a stable allowlist.
- `endPort` allows a port range when the CNI supports it. Verify support rather than assuming it.

### Default deny, then allow

```yaml
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: default-deny-all
  namespace: team-a
spec:
  podSelector: {}
  policyTypes:
    - Ingress
    - Egress
```

```yaml
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: allow-dns-and-api
  namespace: team-a
spec:
  podSelector:
    matchLabels:
      app: api
  policyTypes:
    - Ingress
    - Egress
  ingress:
    - from:
        - namespaceSelector:
            matchLabels:
              kubernetes.io/metadata.name: ingress-nginx
      ports:
        - protocol: TCP
          port: 8080
  egress:
    - to:
        - namespaceSelector:
            matchLabels:
              kubernetes.io/metadata.name: kube-system
      ports:
        - protocol: UDP
          port: 53
        - protocol: TCP
          port: 53
    - to:
        - namespaceSelector:
            matchLabels:
              kubernetes.io/metadata.name: data
          podSelector:
            matchLabels:
              app: postgres
      ports:
        - protocol: TCP
          port: 5432
```

Adapt labels and ports to the detected cluster. Do not paste this as a production policy without matching the real ingress namespace, DNS service and backend port.

### Isolation design checklist

- [ ] Namespace labels used by selectors are present and stable (`kubernetes.io/metadata.name` is set by the API server).
- [ ] Default-deny covers both directions, not only ingress.
- [ ] DNS is allowed to the cluster resolver on UDP and TCP port 53.
- [ ] Ingress is allowed only from the actual controller namespace or health-check source.
- [ ] Egress is allowed only to named destinations and ports.
- [ ] Health checks, metrics scraping and log shipping were considered.
- [ ] The policy was applied in a non-production namespace first.
- [ ] Allowed and denied connections were both tested.
- [ ] A rollback policy or deletion path exists and is approved.

## CNI enforcement

| Question | Evidence | Consequence |
|---|---|---|
| Which CNI is installed? | DaemonSet, pod images, node CNI configuration, `kubectl get pods -n kube-system` | Determines which policy features exist |
| Does it enforce NetworkPolicy? | Vendor documentation plus a real denied connection | A policy object alone proves nothing |
| Does it support egress policy? | Documentation and a denied egress test | Ingress-only enforcement leaves egress open |
| Does it support FQDN or admin policy? | Installed CRDs and version | Do not write a CRD the cluster does not serve |
| Where are drops counted? | CNI metrics, flow logs, policy counters | Proves enforcement and supports diagnosis |

Some CNIs, including a plain flannel deployment, do not implement NetworkPolicy. Others enforce a subset or require a feature enabled at install time. Discover, then test. Record the result as **enforced**, **not enforced** or **unverified**.

## Ingress

```yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: web
  namespace: team-a
spec:
  ingressClassName: nginx
  tls:
    - hosts:
        - www.example.com
      secretName: www-example-tls
  rules:
    - host: www.example.com
      http:
        paths:
          - path: /
            pathType: Prefix
            backend:
              service:
                name: web
                port:
                  number: 80
```

| Field | Rule |
|---|---|
| `ingressClassName` | Must name an installed IngressClass; a missing class can mean no controller acts |
| `rules[].host` | Exact host match; a mismatch falls to the default backend |
| `pathType` | Required: `Exact`, `Prefix` or `ImplementationSpecific` |
| `tls[].secretName` | Secret of type `kubernetes.io/tls` in the same namespace as the Ingress |
| `defaultBackend` | Handles unmatched requests; controller default applies if unset |
| Annotations | Controller-specific, non-portable and versioned; record the controller version |

`Prefix` matches on path elements, so `/api` matches `/api` and `/api/v1` but not `/apix`. `Exact` is case-sensitive and does not match a trailing-slash variant. `ImplementationSpecific` delegates matching to the controller, so test the real paths.

## Gateway API

```yaml
apiVersion: gateway.networking.k8s.io/v1
kind: HTTPRoute
metadata:
  name: web
  namespace: team-a
spec:
  parentRefs:
    - name: public
      namespace: gateway-system
  hostnames:
    - www.example.com
  rules:
    - matches:
        - path:
            type: PathPrefix
            value: /
      backendRefs:
        - name: web
          port: 80
```

| Object | Scope | Purpose |
|---|---|---|
| `GatewayClass` | Cluster | Names the controller and its capabilities; at least one is required |
| `Gateway` | Namespaced | Listeners, ports, protocols, hostnames and TLS certificate references |
| `HTTPRoute` | Namespaced | Hostname and path matching, header and method matching, weighted backends |
| `ReferenceGrant` | Namespaced | Explicitly permits a cross-namespace reference, such as a backend Service |
| `TLSRoute`, `GRPCRoute` | Namespaced | Protocol-specific routing; graduation differs by release |

Decision rules:

1. Use the API the installed controller actually serves. Check `kubectl get crd` and the GatewayClass supported features.
2. Gateway API core resources are `v1`; newer route types and fields may be Standard or Experimental. Confirm the channel and CRD version before relying on one.
3. Cross-namespace backend references need a `ReferenceGrant` in the target namespace. A missing grant looks like a broken backend.
4. Multiple listeners must be distinct by protocol, port and hostname; conflicting listeners can invalidate the Gateway.
5. Weighted `backendRefs` enable canary splitting, but health, retries and timeouts remain implementation-specific.
6. Ingress and Gateway API can coexist. Migrating is not free: annotations, rewrite behavior, auth and rate limits may have no direct equivalent.

## TLS at the edge

- The certificate Secret must be of type `kubernetes.io/tls` with `tls.crt` and `tls.key`. The chain must include intermediates the client does not already trust.
- Ingress reads the Secret from its own namespace. A Gateway reads certificate references from the Gateway namespace; cross-namespace references require the implementation's supported grant.
- The certificate must cover the exact SNI hostname, including wildcard scope. A default certificate means no rule matched or the reference is unreadable.
- Termination decrypts at the edge; passthrough forwards encrypted bytes and moves certificate responsibility to the backend.
- Redirect HTTP to HTTPS only after the HTTPS route is proven; a broken redirect causes a total outage.
- Monitor expiry and rotation. A manually uploaded certificate has no renewal unless something renews it.
- Do not disable verification or downgrade TLS to make a probe pass.

## Sources

Retrieved 2026-12-08.

- Kubernetes, "Network Policies" — isolation, additive rules, selectors, default deny. https://kubernetes.io/docs/concepts/services-networking/network-policies/
- Kubernetes, "Ingress" — class, path types, TLS and default backend. https://kubernetes.io/docs/concepts/services-networking/ingress/
- Gateway API, "API Overview" — GatewayClass, Gateway, route types, listeners and channels. https://gateway-api.sigs.k8s.io/docs/concepts/api-overview/
- Gateway API, "Versioning" — Standard and Experimental channels. https://gateway-api.sigs.k8s.io/docs/concepts/versioning/
- Kubernetes, "Declare Network Policy" — worked policy examples. https://kubernetes.io/docs/tasks/administer-cluster/declare-network-policy/
- Calico and Cilium documentation, only when detected — enforcement models and observability. https://docs.tigera.io/calico/latest/ and https://docs.cilium.io/
