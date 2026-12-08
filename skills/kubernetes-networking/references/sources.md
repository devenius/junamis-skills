# Networking source register and evidence standard

## When to load this reference

Load when you need the dated source list, the version boundary behind a networking claim, or the evidence standard for saying a Service, DNS name, route or policy actually works.

## Retrieval record

All pages below were retrieved on **2026-12-08**. The Kubernetes documentation site served the v1.37 line at that time; v1.36 and v1.35 are available under their versioned hosts. The installed cluster minor must be read from `kubectl version` and governs which behavior applies.

## Primary sources

| Source | Used for | Version boundary |
|---|---|---|
| Kubernetes, "Service" — https://kubernetes.io/docs/concepts/services-networking/service/ | Types, ports, selectors, headless, traffic policies, load balancer status | Service API is stable; provider behavior is not |
| Kubernetes, "EndpointSlices" — https://kubernetes.io/docs/concepts/services-networking/endpoint-slices/ | Slice structure, conditions, sizing, mirroring | `discovery.k8s.io/v1`; check the cluster minor |
| Kubernetes, "DNS for Services and Pods" — https://kubernetes.io/docs/concepts/services-networking/dns-pod-service/ | FQDN forms, search list, `ndots`, SRV | Defaults can be changed by cluster config |
| Kubernetes, "Network Policies" — https://kubernetes.io/docs/concepts/services-networking/network-policies/ | Isolation model, additive rules, selectors | Enforcement depends on the CNI |
| Kubernetes, "Ingress" — https://kubernetes.io/docs/concepts/services-networking/ingress/ | Class, rules, path types, TLS, default backend | Controller behavior and annotations vary |
| Kubernetes, "Ingress Controllers" — https://kubernetes.io/docs/concepts/services-networking/ingress-controllers/ | Controller selection and class ownership | Installed controller and version decide |
| Gateway API, "API Overview" — https://gateway-api.sigs.k8s.io/docs/concepts/api-overview/ | Resource model, attachment, channels, route types | CRD version and channel decide |
| Gateway API, "Versioning" — https://gateway-api.sigs.k8s.io/docs/concepts/versioning/ | Standard versus Experimental graduation | Graduation differs per resource |
| CoreDNS manual — https://coredns.io/manual/ | Corefile, cache, forward, stub domains | Plugin set depends on the build |
| Kubernetes, "kube-proxy" — https://kubernetes.io/docs/reference/command-line-tools-reference/kube-proxy/ | Datapath modes and configuration | Mode must be discovered |
| Kubernetes, "Debug Services" — https://kubernetes.io/docs/tasks/debug/debug-application/debug-service/ | Diagnostic sequence | Read-only guidance |
| Calico — https://docs.tigera.io/calico/latest/ | Policy enforcement and observability, only if detected | Product version decides |
| Cilium — https://docs.cilium.io/ | eBPF datapath and policy, only if detected | Product version decides |

## Version boundaries to state explicitly

- **Cluster minor.** API deprecations and default behavior change per minor. Read the server version, not the client alone.
- **CNI and version.** NetworkPolicy support, egress policy, FQDN policy, admin policy and drop metrics are product features.
- **Datapath.** iptables, IPVS, nftables and eBPF differ in scaling, source address and connection handling.
- **Ingress controller.** Annotations, path matching edge cases, timeouts, body limits and default backend behavior are controller-specific.
- **Gateway API CRD version and channel.** A field in the current specification may be absent or Experimental in the installed CRDs.
- **CoreDNS build and Corefile.** Caching, forwarding and stub domains are configuration, not Kubernetes defaults.
- **Cloud edge.** DNS, load balancer, certificate and firewall behavior belongs to the provider and must be verified there.

## Evidence standard

A claim is reportable only when it names the command or observation, the object, the namespace and the timestamp. Use these grades:

| Grade | Meaning |
|---|---|
| Verified | A probe or object read from the named source proves the claim |
| Inferred | Consistent with the evidence but not directly tested |
| Unverified | Not observed; access, tooling or approval was missing |
| Unsupported | The installed CNI or controller does not provide the feature |

Examples:

- "Service `web` in `team-a` has three ready endpoints" requires a slice read, not an Ingress status code.
- "DNS resolves" requires resolution from the source namespace, not from an operator host.
- "Policy enforced" requires a denied connection that actually failed, not a policy object that exists.
- "TLS is correct" requires the served chain for the real SNI name.

## What this skill did not do

No cluster command in this skill was executed against a live cluster while authoring. Every example is a template to be adapted and validated by the user with the detected versions. Do not present a template as a tested configuration.

## Sources

Retrieved 2026-12-08.

- The primary sources listed in the table above.
- Kubernetes documentation version selector, v1.37 / v1.36 / v1.35 — used to confirm the current supported documentation lines.
