# Kubernetes networking failure modes

## When to load this reference

Load when a cluster traffic path is broken, a change cut connectivity, or the symptom matches a known trap: empty endpoints, port mismatch, DNS search surprise, policy gap, unenforced policy, edge class confusion, TLS mismatch or a cloud-edge gap.

## Recovery principles

1. Restore the last known-good route or policy before deep diagnosis if production is down.
2. Change one object at a time and re-probe from the same source.
3. Never widen a policy, expose a Service or disable TLS to shorten an incident.
4. Preserve the failing object and its events before deleting or recreating it.
5. Record what was restored, by whom, and what remains unverified.

## Failure table

| Failure | Signature | Confirm with | Recovery |
|---|---|---|---|
| Selector mismatch | Service has no endpoints or the wrong pods | Compare `spec.selector` with pod labels and slice addresses | Fix the selector or labels; do not add endpoints by hand |
| Port mismatch | Endpoints exist but connections are refused | `targetPort` versus container port name and number; pod listener | Correct the name or number; restart is not the fix |
| Readiness gate | Pods run but are not in the ready slice | Pod conditions, probe events, slice `conditions.ready` | Fix readiness with `kubernetes-workloads`; remove forced readiness |
| Service namespace | Service resolves but nothing answers | Service and pods in different namespaces | Recreate the Service beside the pods or use the correct FQDN |
| DNS short name | Works in one namespace, fails in another | Resolve FQDN and short name; read search list and `ndots` | Use the FQDN for cross-namespace dependencies |
| DNS blocked | Name resolution times out after a policy change | Egress policy selecting the pod; DNS port allowance | Allow UDP and TCP 53 to the cluster resolver |
| Policy additive surprise | A "deny" object exists but traffic flows | List every selecting policy in both directions | Remove or narrow the permissive rule; there is no deny override |
| Missing DNS allow | Everything fails after default-deny | Policy list, CoreDNS health, resolution probe | Add the DNS allowance, then re-test |
| CNI not enforcing | A denied probe succeeds | CNI identity and a real connection test | Record the limitation; use a supported control |
| Ingress class | Route ignored, served by another controller or default | `ingressClassName`, IngressClass default, controller logs | Set the intended class; remove duplicate defaults |
| Path type | One path 404s, another works | Exact/Prefix tests against real paths | Correct the path type or path value |
| TLS Secret namespace | Default certificate or unreadable reference | Ingress/Gateway namespace, Secret namespace and type | Move or reference the Secret correctly; never copy private keys casually |
| Incomplete chain | Some clients trust the certificate, others do not | Served chain and client trust store | Serve the full intermediate chain |
| SNI mismatch | Certificate warning for one hostname | Certificate SANs and the requested host | Issue a certificate covering the host |
| Cloud edge gap | In-cluster path works, public path fails | Provider DNS, load balancer, firewall and certificate status | Hand off evidence to `cloud`; do not guess |
| Host-network bypass | Policy does not affect a pod | Pod `hostNetwork`, CNI documentation | Use a supported control or isolate the workload differently |

## Diagnosis order

```text
1. Confirm context and namespace
2. Resolve the FQDN from the source pod
3. Check Service selector and targetPort
4. Read EndpointSlice conditions and addresses
5. Connect to the pod IP and port directly
6. List all selecting NetworkPolicies, both directions
7. Attempt an allowed and a denied connection
8. Test the edge host and path; read controller logs
9. Verify the certificate chain and SNI
10. Hand off provider DNS, load balancer and firewall evidence
```

Stop at the first failing hop. A later hop cannot be convicted while an earlier one is broken.

## DNS failure detail

| Symptom | First check | Do not |
|---|---|---|
| FQDN works, short name fails | Search list, `ndots`, namespace | Add a catch-all search domain |
| Timeout rather than NXDOMAIN | CoreDNS pods, service, policy, node resolver | Assume the record is absent |
| One namespace only | Duplicate Service names, namespace in the FQDN | Flush a cache before reading the answer |
| Intermittent answers | CoreDNS load, cache TTL, packet loss | Raise timeouts without evidence |
| External name resolves internally | `ndots` sends the query to cluster domains first | Rename the external record without checking clients |

## Policy failure detail

- A policy with `podSelector: {}` selects every pod in its namespace. That is how default deny is expressed.
- `namespaceSelector` matches namespace labels, not names. `kubernetes.io/metadata.name` is automatically set, which makes name-based selection possible.
- A single `from`/`to` entry with both `namespaceSelector` and `podSelector` means pods in matching namespaces with matching labels. Separate list entries are ORed.
- Egress policy does not automatically allow replies beyond the tracked connection. Long-lived or asymmetric flows need care.
- Admin-level or cluster-wide policy CRDs are CNI-specific. Do not present them as upstream NetworkPolicy.
- A policy change that removes an allow can isolate a workload instantly. Keep the previous manifest and an approved rollback.

## Edge failure detail

- 404 usually means no host or path matched; 502 means the controller could not reach the backend; 503 means no healthy backend.
- Controller logs and metrics distinguish "route not accepted" from "backend failed". Read them before editing the Ingress.
- An Ingress with no rules sends everything to the default backend. Confirm that is intended.
- Gateway API `Accepted` and `ResolvedRefs` conditions name the failing reference. A missing ReferenceGrant often appears as an unresolved backend.
- Certificate renewal failures are silent until expiry. Monitor the served certificate, not only the Secret creation date.

## Reporting a failure

State the failing tuple, the failing hop with evidence, the object that changed, the rollback, and the cloud or host layers left unverified. Never report an unrun test, an unapplied rollback or a policy as enforced when it was only accepted by the API.

## Sources

Retrieved 2026-12-08.

- Kubernetes, "Debug Services" — service, endpoint and DNS diagnosis. https://kubernetes.io/docs/tasks/debug/debug-application/debug-service/
- Kubernetes, "Network Policies" — additive semantics and selectors. https://kubernetes.io/docs/concepts/services-networking/network-policies/
- Kubernetes, "DNS for Services and Pods" — search list and `ndots`. https://kubernetes.io/docs/concepts/services-networking/dns-pod-service/
- Kubernetes, "Ingress" — path types, default backend and TLS. https://kubernetes.io/docs/concepts/services-networking/ingress/
- Gateway API, "API Overview" — attachment, listeners and route status. https://gateway-api.sigs.k8s.io/docs/concepts/api-overview/
