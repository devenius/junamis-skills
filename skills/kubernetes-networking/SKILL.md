---
name: kubernetes-networking
description: "Trace and design Kubernetes cluster traffic: Service types and selectors, EndpointSlices, kube-proxy or eBPF datapath, CoreDNS names and search paths, Ingress and Gateway API routes, TLS at the edge, and NetworkPolicy with real CNI enforcement. Use when a Service has no endpoints, an Ingress returns 502 or 503, DNS resolves in one namespace but not another, a policy looks correct but traffic is allowed, or namespace isolation is being designed. Diagnosis is read-only; the user applies changes."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: kubernetes
  category: infrastructure-devops
  kind: capability
---

# Kubernetes networking

## Purpose and activation

Establish, with evidence, which hop of a Kubernetes traffic path is failing, and design the smallest reviewable change to Service, DNS, edge routing or policy that fixes it. The deliverable is a named source, destination, port and namespace; the ordered path from client to container; evidence at each hop; the ordered policy set and its enforcement status; a validated route or policy plus rollback; and an explicit list of what was not tested.

Activate this skill when:

- A Service exists but has no endpoints, or traffic reaches the wrong pods.
- An Ingress or Gateway route returns 404, 502 or 503 for one host while another host works.
- Cluster DNS resolves a Service in one namespace but not another, or a short name reaches an unexpected namespace.
- A NetworkPolicy appears correct but traffic is still allowed, or isolation is being designed for a namespace or tenant.
- TLS at the edge serves the wrong certificate, an incomplete chain, or a default certificate.
- Traffic works from a pod but not through the edge, or the reverse.

## When not to use

- **The readiness probe, container port or pod template is wrong.** Use `kubernetes-workloads`; a Service cannot route to a port the container does not listen on.
- **The ingress controller lacks RBAC to read TLS Secrets.** Use `kubernetes-security`; the route is correct but admission of the Secret is not.
- **The cloud load balancer, DNS zone, certificate or firewall is wrong.** Use `cloud` or `cloud-architecture`; only the in-cluster object and its status are in scope here.
- **The fault is a node socket, conntrack table, iptables rule or MTU.** Use `linux-networking` with node-level evidence, not cluster object edits.
- **The task is a Helm release or an ingress controller upgrade.** Use `kubernetes-operations`.
- **The question is application-level authorization or request routing inside the app.** Use `authentication-authorization` or the application framework skill.
- **A service mesh is being adopted as a platform decision.** Treat it as an optional composition, not a default fix. A mesh can add mTLS, retries and traffic policy, but it also adds sidecar or ambient datapath behavior, policy interaction and new failure modes.
- **A test against a third-party host or an exploit attempt is requested.** Refuse; test only workloads and namespaces the requester owns.

## Project discovery

Record evidence before proposing any change. Do not assume a CNI, datapath mode, controller or API version.

| Area | Collect |
|---|---|
| Cluster | `kubectl config current-context`, `kubectl version`, `kubectl cluster-info`, API server version, distribution and managed-service constraints. |
| Namespace | Target namespace, source namespace, and explicit confirmation that both are the intended ones. |
| CNI and datapath | CNI plugin and version, kube-proxy mode (iptables, IPVS, nftables) or eBPF replacement, whether the CNI enforces NetworkPolicy, egress and FQDN policy support. |
| Services | Every Service selecting the workload: `type`, `clusterIP`, `ports`, `targetPort`, `selector`, `externalTrafficPolicy`, `internalTrafficPolicy`, `sessionAffinity`, `publishNotReadyAddresses`. |
| Endpoints | EndpointSlices for the Service, `ready`/`serving`/`terminating` conditions, ports, address types, and whether endpoints are controller-managed or manual. |
| DNS | Cluster domain, CoreDNS version and Corefile, `dnsPolicy`, `dnsConfig`, search domains and `ndots`, NodeLocal DNSCache presence. |
| Edge | IngressClass or GatewayClass, controller and version, hostnames, path types, default backend, TLS Secret namespace and certificate source. |
| Gateway API | Installed CRD versions and channel (Standard or Experimental), supported features on the GatewayClass, ReferenceGrant usage. |
| Policy | All NetworkPolicies selecting source and destination, default-deny objects, namespace labels, CNI-specific policy CRDs, and policy drop counters. |
| Exposure | Public hostnames, certificate issuer, redirect policy, allowed client populations and who owns the DNS record. |
| Acceptance | The exact probe (source pod or client, destination, port, protocol, hostname) and the owner who accepts the result. |

If the CNI, controller or policy engine cannot be identified, mark that layer unverified and do not claim enforcement.

## Workflow

1. **Freeze the symptom and the tuple.** Write source namespace and pod, destination hostname or Service, port, protocol, and the observed error: NXDOMAIN, timeout, refused, reset, 404, 502 or 503. Record when it started and what changed.
2. **Confirm context and namespace.** Read `kubectl config current-context` and the namespace aloud in the report. Refuse to proceed if the context is production and the request is exploratory without confirmation.
3. **Draw the path before touching objects.** Client → DNS → load balancer or ingress → Service → EndpointSlice → pod → container port. Name the object responsible for each hop.
4. **Prove DNS first.** From a pod in the source namespace, resolve the fully qualified name `<service>.<namespace>.svc.<cluster-domain>` and the short name. Compare results, then inspect `/etc/resolv.conf` search domains and `ndots`. Distinguish NXDOMAIN from timeout and from a wrong address.
5. **Verify the Service and endpoints.** Confirm the selector matches the intended pods, `targetPort` matches the container port name or number, and EndpointSlices contain ready addresses. An empty slice is the finding; do not debug the Ingress yet.
6. **Read policy before changing it.** List every NetworkPolicy selecting the source for egress and the destination for ingress. Policies are additive; there is no deny rule, and a missing DNS allowance breaks resolution even when the application rule is right.
7. **Test enforcement, not intent.** From a representative pod, attempt one allowed and one denied connection. If the CNI does not enforce NetworkPolicy, record that the object is declarative intent only.
8. **Inspect the edge route.** Confirm the IngressClass or GatewayClass is the installed one, the host and path match, the path type is deliberate, and the backend Service and port exist. For Gateway API, check `parentRefs`, listener hostname, `backendRefs` and any ReferenceGrant.
9. **Check TLS at the edge.** Confirm the Secret is `kubernetes.io/tls`, lives where the controller expects it, contains a complete chain, and covers the SNI hostname. Check redirect and termination versus passthrough.
10. **Design the minimal change.** Prefer fixing selector, port, DNS name or policy over adding broad rules. Write the object diff, render it, and use server-side dry run. State the rollback object.
11. **Hand off and verify.** The user applies. Then re-run the original probe, the denied probe, a certificate check and an unrelated path to prove blast radius. Report what remains unverified, including cloud-layer DNS and load-balancer behavior.

## Correctness, security, performance and operations

**Correctness**

- A Service is a virtual IP and rule set, not a proxy process. "The Service is up" means only that the object exists.
- EndpointSlice `ready` is effectively `serving` and not `terminating`; `publishNotReadyAddresses` forces readiness for the Service and hides a real readiness failure.
- `targetPort` may be a name. A renamed container port silently empties the slice; compare names, not only numbers.
- Headless Services (`clusterIP: None`) return pod addresses through DNS and bypass kube-proxy load balancing. Clients must handle the address set.
- NetworkPolicy is additive and direction-specific. Both the source egress policy and the destination ingress policy must allow a connection.
- Policy does not apply to every traffic class: host-network pods, some node-local paths and certain CNI-specific flows bypass or are handled differently. Verify with a real connection.
- Ingress `pathType` is required. `Prefix` matches path elements, not string prefixes; `Exact` is case-sensitive and does not match a trailing slash variant.
- Gateway API resources graduate at different releases. Confirm the installed CRD version and channel before claiming a field or feature is available.

**Security**

- Read-only by default. The user runs `kubectl apply`, `delete`, `label`, `annotate` and controller changes; this skill prepares and verifies.
- Never "fix connectivity" with an allow-all ingress or egress policy in production. Scope to named selectors, namespaces, ports and CIDRs, and require explicit approval for any temporary exception.
- Preserve DNS and health-check paths when adding default-deny. A policy that blocks CoreDNS or the ingress controller looks like an application outage.
- TLS private keys belong in the platform Secret store, never in a manifest, chat or report. Do not print Secret values; cite only the Secret name and namespace.
- Exposing a route is a security change: name the new reachable population and the owner who accepts it.
- `ipBlock` uses cluster-external CIDRs; pod IPs are ephemeral. Do not encode pod addresses as a stable allowlist.
- A policy the CNI ignores passes validation and protects nothing. Record enforcement as verified, unverified or unsupported.

**Performance**

- DNS latency and `ndots` expansion multiply queries. Measure resolution separately from connect, and consider NodeLocal DNSCache only as a deliberate platform change.
- kube-proxy mode changes rule evaluation and connection handling. iptables, IPVS and nftables differ in scale behavior; do not tune one using another's assumptions.
- `externalTrafficPolicy: Local` preserves client source address but can drop traffic on nodes without a local endpoint. Check node coverage before choosing it.
- Session affinity pins clients to endpoints and can imbalance load. Verify the timeout and the failover behavior.
- Ingress body limits, timeouts, buffering and retries are controller-specific. Do not assume a default that the installed controller does not document.
- Edge TLS termination and large bodies move cost and latency to the controller; measure at the edge, not only inside the pod.

**Operations**

- Name the context, namespace, controller, CNI and datapath mode in every claim. Cluster views differ by distribution.
- Prefer version-controlled Ingress, Gateway and policy objects over annotations and ad-hoc `kubectl` edits.
- Keep a copy of the previous policy and route before a change; a default-deny rollout needs a tested rollback.
- Record whether Gateway API is Standard or Experimental; an experimental field can disappear on upgrade.
- Ingress annotations are controller-specific and non-portable. Treat them as versioned configuration, not as Kubernetes API.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Empty endpoints | Service has no addresses; edge returns 503 | Compare selector to pod labels, `targetPort` to container port, namespace to Service namespace; fix the object that diverges. |
| Readiness gate | Pods run but are absent from the slice | Inspect readiness probe and events; if `publishNotReadyAddresses` is set, treat it as a temporary workaround and fix readiness. |
| DNS search surprise | Short name resolves in one namespace, not another | Use the fully qualified name for cross-namespace dependencies; inspect `ndots` and search list; do not add broad search domains. |
| DNS blocked by policy | Names fail after a default-deny egress change | Allow DNS to the cluster resolver on port 53 for UDP and TCP from the selected pods; re-test resolution. |
| Policy ordering myth | A deny object exists but traffic flows | List all selecting policies; remember they are additive. Remove the permissive rule or narrow it; there is no override. |
| CNI does not enforce | Policy accepted, denied probe succeeds | Record the limitation, name the CNI, and use a supported policy mechanism or compensating control. |
| Ingress class mismatch | Route ignored or served by another controller | Confirm `ingressClassName` and IngressClass default; inspect the actual controller logs. |
| Path type error | One path 404s while a sibling works | Test `Exact` and `Prefix` against the real request path; trailing slashes and element boundaries matter. |
| TLS wrong or incomplete | Browser warning, default certificate or chain error | Fix Secret namespace, type, chain and hostname coverage; verify with the real SNI name. |
| Cloud edge mismatch | In-cluster route correct, public name still fails | Hand off DNS, load balancer, certificate and firewall evidence to `cloud`; do not guess at provider state. |
| Destructive isolation | Default-deny cuts production traffic | Apply in a non-production namespace first, keep the prior policy, and require approval plus a timed rollback. |

When blocked, state the hop that could not be observed, why, the residual risk, and the access or approval needed. Never present an unrun probe or a denied test as passed.

## Verification and completion criteria

- Context and namespace were confirmed, and the source, destination, port and protocol are written down.
- The ordered path is named, and each hop has evidence or is marked unverified.
- DNS was tested with both the FQDN and the short name from the source namespace, including search and `ndots` behavior.
- The Service selector, `targetPort` and EndpointSlice contents were checked; ready addresses are present or the cause is identified.
- Every selecting NetworkPolicy was reviewed, and allowed and denied connections were attempted from a representative pod.
- CNI enforcement status is recorded as verified, unsupported or unverified.
- The edge route names the installed controller, class, host, path type and backend port; TLS Secret namespace and chain were checked.
- A minimal diff, server-side dry-run result and rollback object exist; the user, not this skill, applied the change.
- Cloud DNS, load balancer and certificate layers outside the cluster are named as out of scope or handed off.

Complete when the requester can answer: what failed, how it was proven, what changes, how to revert it, and what remains untested.

## Related first-party skills

- `kubernetes` — parent cluster context, version and child selection.
- `kubernetes-workloads` — labels, container ports, readiness and the Service selector contract.
- `kubernetes-security` — RBAC for controllers, TLS Secret access and admission.
- `kubernetes-operations` — controller rollout, Helm release state and metrics.
- `linux-networking` — node sockets, conntrack, iptables/nftables and packet capture when the fault is below the cluster objects.
- `cloud` and `cloud-architecture` — load balancers, DNS zones, certificates, private endpoints and provider firewalls.
- `security` — exposure review when a route or policy widens reachability.
- `observability` — ingress, DNS, flow and policy telemetry for detection.
- `reliability-incident-response` — active production connectivity incidents.
- `docker-compose` — local wiring that differs from cluster DNS, ports and policy.

Load only the hop in question. A policy-only change normally needs this skill; add `cloud` when the public name or load balancer is in the path.

## External recommendations

None. No external skill, chart, policy bundle or manifest is recommended or bundled. Use the Kubernetes documentation for the detected minor, the installed CNI and controller documentation, and the Gateway API specification for the installed CRD version. Third-party controllers and policy sets must be reviewed, pinned and license-checked. The first-party fallback is this skill, its references and the official documentation for the detected versions.

## Sources

All pages below were retrieved on 2026-12-08. Kubernetes documentation followed the v1.37 site; confirm the minor reported by `kubectl version` before applying a claim.

- Kubernetes, "Service" — types, `targetPort`, headless, traffic policies. https://kubernetes.io/docs/concepts/services-networking/service/
- Kubernetes, "EndpointSlices" — conditions, address types, slice sizing. https://kubernetes.io/docs/concepts/services-networking/endpoint-slices/
- Kubernetes, "DNS for Services and Pods" — FQDN forms, search list and `ndots:5`. https://kubernetes.io/docs/concepts/services-networking/dns-pod-service/
- Kubernetes, "Network Policies" — additive semantics, selectors, default deny. https://kubernetes.io/docs/concepts/services-networking/network-policies/
- Kubernetes, "Ingress" — `ingressClassName`, path types, TLS and default backend. https://kubernetes.io/docs/concepts/services-networking/ingress/
- Kubernetes, "Ingress Controllers" — controller choice and class behavior. https://kubernetes.io/docs/concepts/services-networking/ingress-controllers/
- Gateway API, "API Overview" — GatewayClass, Gateway, Routes, `parentRefs`, Standard channel. https://gateway-api.sigs.k8s.io/docs/concepts/api-overview/
- CoreDNS, "CoreDNS Manual" — Corefile, plugins and forwarding. https://coredns.io/manual/
- Kubernetes, "kube-proxy" reference — modes and configuration. https://kubernetes.io/docs/reference/command-line-tools-reference/kube-proxy/
- Kubernetes, "Debug Services" — endpoint and DNS diagnostic sequence. https://kubernetes.io/docs/tasks/debug/debug-application/debug-service/
- Calico and Cilium documentation, only when detected — policy enforcement and drop observability. https://docs.tigera.io/calico/latest/ and https://docs.cilium.io/

CNI behavior, Gateway API CRD versions, ingress annotations and kube-proxy modes differ by installation and release. Confirm them before making a version-dependent claim.

## Reference map

| File | Load when |
|---|---|
| [Traffic path](references/traffic-path.md) | You need the ordered hop-by-hop path and the evidence to capture at each hop. |
| [Services and DNS](references/services-and-dns.md) | Service type, selector, EndpointSlice, datapath or CoreDNS behavior is the question. |
| [Policy and ingress](references/policy-and-ingress.md) | You are designing NetworkPolicy, CNI enforcement, Ingress, Gateway API or edge TLS. |
| [Failure modes](references/failure-modes.md) | Endpoints are empty, DNS is inconsistent, a route returns 5xx or a policy does not hold. |
| [Sources](references/sources.md) | You need the dated source register, version boundaries or the evidence standard. |
