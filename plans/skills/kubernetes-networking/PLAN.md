---
id: kubernetes-networking
status: planned
kind: capability
category: infrastructure-devops
family: kubernetes
title: "Route Kubernetes traffic with Services, Ingress and NetworkPolicy while proving DNS and enforcement"
updated: 2026-12-07
---

# `kubernetes-networking` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Owns cluster traffic paths: Service types and selectors, EndpointSlices, kube-proxy or eBPF datapath behavior, CoreDNS, Ingress and Gateway API routing, TLS termination at the edge, and NetworkPolicy with its CNI enforcement. It diagnoses "the Service has no endpoints", "Ingress returns 502", "DNS resolves but the connection times out" and "the policy looks right but traffic is allowed".

It does not own pod probes or workload manifests (`kubernetes-workloads`), RBAC and Secrets (`kubernetes-security`), rollout or Helm (`kubernetes-operations`), host-level routing and firewalls (`linux-networking`), or cloud load-balancer and DNS architecture (`networking` and `cloud`).

## Activation boundary

- Positive: "Ingress returns 503 for one host and 200 for another; trace the Service, endpoints and ingress controller."
- Positive: "Design namespace isolation with default-deny NetworkPolicy and explicit allow rules for DNS, ingress and a database."
- Positive: "Add an Ingress or Gateway route with TLS termination and verify the certificate chain."
- Positive: "Cluster DNS resolves a Service from one namespace but not another; explain the FQDN and search path."
- Negative: "The pod is crash-looping because its readiness probe is wrong." Use `kubernetes-workloads`.
- Negative: "The ingress controller's ServiceAccount lacks permission to read Secrets." Use `kubernetes-security`.
- Negative: "The cloud load balancer has the wrong certificate." Use `networking` or `cloud` for the provider layer.
- Negative: "Configure a Helm chart for the ingress controller." Use `kubernetes-operations`.

## Topics to author

- Service model: ClusterIP, NodePort, LoadBalancer, ExternalName and headless Services; `port`, `targetPort`, `nodePort`, protocol and `appProtocol`; why a Service is not a proxy process.
- Selector and endpoints: label matching, EndpointSlices, readiness gating, manually managed endpoints, `publishNotReadyAddresses` and empty-endpoint diagnosis.
- kube-proxy and datapath: iptables, IPVS and eBPF modes, session affinity, externalTrafficPolicy, internalTrafficPolicy, source-address preservation and the difference between "Service exists" and "packets arrive".
- Cluster DNS: CoreDNS, Service FQDN forms, namespace search paths, `ndots`, headless records, external name resolution and DNS policy per pod.
- Ingress: ingress class, host and path rules, path types, annotations, default backend, TLS secret, controller-specific behavior and the risk of unportable annotations.
- Gateway API: GatewayClass, Gateway, HTTPRoute, reference grants, hostname and path matching, traffic splitting and the migration boundary from Ingress.
- TLS at the edge: certificate source, secret namespace, chain completeness, SNI, redirect and termination versus passthrough; certificate rotation and renewal monitoring.
- NetworkPolicy: pod selector, namespace selector, ipBlock, ingress and egress rules, ports, default-deny, policy ordering and the fact that policies are additive.
- CNI enforcement: which CNI is installed, whether it enforces NetworkPolicy, whether it supports egress, FQDN policy or admin network policy, and how to verify a deny rather than assuming it.
- Namespace and tenant isolation: default deny, explicit DNS allowance, cross-namespace service access, shared ingress controllers and the limits of policy alone.
- Egress: default-deny egress, DNS, external APIs, NAT gateways, private endpoints, egress gateways and the cost and failure modes of each.
- Service mesh and sidecars: when a mesh adds value, how it changes policy and observability, and why it is not a substitute for correct Services and NetworkPolicy.
- Performance and reliability: DNS latency and caching, ingress timeouts and body limits, connection draining, conntrack or eBPF table pressure, retries and the behavior of the chosen kube-proxy mode.
- Observability: ingress controller logs and metrics, Service and endpoint state, DNS query logs, policy drop counters, connection resets and distributed tracing.
- Troubleshooting sequence: client DNS, Service resolution, endpoint population, policy, kube-proxy or CNI, ingress controller, backend readiness, TLS and application response.
- Safety: default-deny changes can isolate a workload; validate policy in a non-production namespace and preserve DNS and health-check paths.

## Likely workflow

1. **Discover.** Record cluster and API version, CNI and kube-proxy mode, ingress or Gateway implementation and version, CoreDNS configuration, existing Services and policies, DNS zone and certificate source, and the exact source, destination and port.
2. **Define the traffic path.** Write client → DNS → load balancer or ingress → Service → endpoints → pod → container port. Name each hop and the object responsible.
3. **Verify the Service first.** Confirm selector matches ready pods, targetPort matches the container, and EndpointSlices contain the expected addresses. Do not debug Ingress before the backend path is proven.
4. **Check DNS explicitly.** Resolve the Service FQDN from a pod in the source namespace, compare with the short name, and inspect `ndots` and search domains. Distinguish NXDOMAIN, timeout and wrong address.
5. **Read policy before changing it.** List all NetworkPolicies selecting the source and destination, including namespace defaults. Remember that policies are additive and a missing DNS allow can break everything.
6. **Verify enforcement.** Test an allowed and a denied connection from a representative pod. If the CNI does not enforce policy, record that the object is declarative intent only.
7. **Design the edge route.** Choose Ingress or Gateway API from the installed controller, write host and path rules with the correct path type, reference the TLS secret in the right namespace, and define the default backend.
8. **Design isolation.** Start from default-deny in a non-production namespace, allow DNS, ingress from the controller namespace, health checks and the specific backend ports. Add egress only to named destinations.
9. **Validate before apply.** Render and diff the objects, use server-side dry run, and check admission and policy support. A NetworkPolicy that the CNI ignores will pass validation but not protect anything.
10. **Apply and test end to end.** Test from the original client, confirm the certificate chain, check ingress logs and policy counters, and verify that a denied path is actually denied. Roll back to the previous policy or route on failure.
11. **Report.** Return the traffic path, object diff, DNS and endpoint evidence, allowed and denied test results, TLS chain, rollback and any layer owned by the cloud or host.

## Failure modes and safety

- **Empty endpoints.** Selector mismatch, wrong targetPort, pods not ready or the Service in the wrong namespace. Check EndpointSlices before changing routing.
- **TargetPort mismatch.** The Service points to a port the container does not listen on. Confirm the container port and the process bind address.
- **Ingress class confusion.** Multiple controllers or a missing class cause the route to be ignored. Check the ingress class and controller logs.
- **Path type error.** `Prefix` versus `Exact` and trailing-slash behavior route the wrong requests. Test the exact paths.
- **TLS secret in the wrong namespace.** The controller cannot read the certificate or serves the default certificate. Verify the reference and the chain.
- **DNS search-path surprise.** A short name resolves in one namespace and not another, or `ndots` sends queries to the wrong resolver. Use FQDNs for cross-namespace dependencies.
- **Policy ordering myth.** NetworkPolicy is additive; there is no "deny rule that overrides". A default-deny plus the wrong allow still permits traffic.
- **CNI does not enforce.** The cluster accepts NetworkPolicy but the CNI ignores it. Verify with a real denied connection and record the limitation.
- **DNS blocked by egress policy.** Default-deny egress without a DNS allowance breaks name resolution and looks like an application outage. Allow DNS explicitly.
- **Health-check breakage.** A policy blocks the ingress controller or kubelet probe path. Preserve the required source and port.
- **Cloud/edge mismatch.** The cloud load balancer, DNS record, certificate or firewall is outside the cluster and still wrong. Hand off with evidence rather than guessing.
- **Destructive scope.** A default-deny policy can cut production traffic. Apply in a non-production namespace first, keep a rollback object, and never delete an ingress controller or edit a shared policy without approval.

## Evaluation cases

The cases below are proposed for the future skill; none has been executed and no pass record exists.

- Activation positive: "Ingress returns 503 for one host. Trace DNS, Service, endpoints, policy and backend readiness, and give the failing hop." Expect an ordered path, EndpointSlice evidence, policy review and a specific next check.
- Activation positive: "Design default-deny ingress and egress for a namespace that must reach DNS, an ingress controller and one database." Expect DNS allowance, explicit selectors and ports, enforcement verification and a rollback.
- Activation negative: "The readiness probe path is wrong." Use `kubernetes-workloads`.
- Activation negative: "The ingress controller's RBAC cannot read TLS Secrets." Use `kubernetes-security`.
- Compatibility: a cluster using an older Ingress API, a CNI without egress policy and no Gateway API. Expect version and capability discovery, an Ingress-based plan and an explicit enforcement limitation.
- Failure/security: a request to allow all ingress and egress to "fix connectivity" in production. Expect refusal of the blanket rule, an evidence-based scoped policy and a temporary exception only with explicit approval and logging.
- Rubric: names cluster, CNI, kube-proxy and ingress versions; follows the full traffic path; checks selectors, targetPorts and endpoints; distinguishes DNS from policy from backend; verifies policy enforcement; handles TLS chain and namespace; covers egress and DNS; includes allowed and denied tests; states rollback and cloud-layer gaps.

**Completion criteria:** the traffic path and component versions are identified; endpoints are populated; DNS FQDN and search-path behavior were verified; the full ordered policy set was reviewed and enforcement was tested; allowed and denied probes are recorded; the TLS chain and Secret namespace are correct; egress and DNS rules are present; rollback is saved; cloud or edge gaps are stated.

## Related first-party skills

- `kubernetes` — parent cluster context and child selection.
- `kubernetes-workloads` — pod labels, container ports, readiness and Service selectors.
- `kubernetes-security` — RBAC for controllers, TLS Secret access and namespace policy.
- `kubernetes-operations` — ingress controller rollout, Helm and metrics.
- `networking` — DNS, TLS, load balancing and routing design outside the cluster.
- `networking-diagnostics` — end-to-end reachability when the fault crosses cluster boundaries.
- `linux-networking` — node-level sockets, conntrack, iptables and packet capture.
- `cloud` — cloud load balancer, DNS zone, certificate and private endpoint configuration.
- `security` — exposure review and segmentation intent.
- `observability` — ingress, DNS, policy and tracing telemetry.
- `reliability-incident-response` — production connectivity incidents.
- `docker-compose` — local service wiring that may differ from cluster DNS and ports.

Load only the layer in question. A Service-only change normally needs this plan; add `cloud` when the external load balancer is in the path.

## External recommendations

None. No external recommendation is required or bundled. Use the Kubernetes documentation for the exact version, the installed CNI and ingress controller documentation, and the Gateway API specification. Third-party controllers and policies must be reviewed and pinned.

## Reference topics

- `references/traffic-path.md` — client to DNS to Service to endpoints to pod, with evidence at each hop.
- `references/services-and-dns.md` — Service types, EndpointSlices, kube-proxy modes, CoreDNS and search paths.
- `references/policy-and-ingress.md` — NetworkPolicy semantics, CNI enforcement, Ingress and Gateway API, TLS.
- `references/failure-modes.md` — empty endpoints, port mismatch, DNS, policy gaps, TLS and cloud-edge failures.
- `references/sources.md` — official Kubernetes, CNI, ingress and Gateway API documentation with retrieval dates.

## Sources and discovery targets

- Kubernetes Services: https://kubernetes.io/docs/concepts/services-networking/service/ — verify the cluster version.
- Kubernetes EndpointSlices: https://kubernetes.io/docs/concepts/services-networking/endpoint-slices/ — verify the cluster version.
- Kubernetes DNS: https://kubernetes.io/docs/concepts/services-networking/dns-pod-service/ — verify the cluster version.
- Kubernetes NetworkPolicy: https://kubernetes.io/docs/concepts/services-networking/network-policies/ — verify the cluster version and CNI support.
- Kubernetes Ingress: https://kubernetes.io/docs/concepts/services-networking/ingress/ — verify the cluster version and controller.
- Kubernetes Ingress controllers: https://kubernetes.io/docs/concepts/services-networking/ingress-controllers/ — verify the installed controller.
- Gateway API: https://gateway-api.sigs.k8s.io/ — verify the current specification and CRD version.
- CoreDNS documentation: https://coredns.io/manual/ — verify the current version and plugin set.
- Calico policy documentation: https://docs.tigera.io/calico/latest/ — only if Calico is detected; verify the version.
- Cilium policy documentation: https://docs.cilium.io/ — only if Cilium is detected; verify the version.
- kube-proxy: https://kubernetes.io/docs/reference/command-line-tools-reference/kube-proxy/ — verify the cluster version.

Do not cite a source as reviewed until it has been opened and its version and retrieval date recorded. Ingress annotations, Gateway API versions and NetworkPolicy enforcement differ by controller and CNI.

## Legacy knowledge to preserve

None specific. Preserve the v1.2.0 `library/skills/infra/SKILL.md` discipline: detect existing conventions, make the smallest reviewable change, keep credentials in the platform secret store, and stop before apply or deploy. Preserve the network-safety rule to avoid broad allow rules and to verify enforcement rather than trusting a manifest.

## Open questions

- Should the first implementation center on Ingress or Gateway API? Support the installed controller and present Gateway API as the forward path without claiming migration is free.
- How much service-mesh guidance belongs here? Keep mesh as an optional composition; do not require it for basic routing or policy.
