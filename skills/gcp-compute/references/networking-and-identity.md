# Networking and identity

## Ingress: who can reach the workload

| Option | Use when | Trade-off |
|---|---|---|
| Public endpoint | The service is intentionally public | Exposed to the internet; add WAF/IAP/auth as needed. |
| Cloud Run ingress internal | Only VPC/internal traffic | Requires a path from clients. |
| Internal load balancer | Private service across the VPC | More moving parts than a direct endpoint. |
| External load balancer + IAP | Public reachability with identity-aware access | Configure IAP and identity correctly; a misconfiguration locks users out. |
| GKE Gateway/Ingress | Kubernetes-native routing | Verify the implementation and its class. |

## Egress: how the workload reaches dependencies

- **Direct VPC egress** (Cloud Run) or **Serverless VPC Access connector** lets serverless reach private IPs.
- **Cloud NAT** gives private VMs outbound internet without external IPs.
- **Private Google Access** lets a VM without an external IP reach Google APIs.
- **Private Service Connect** exposes a service privately across networks.
- Firewall rules: implied rules block ingress and allow egress; explicit rules must permit the exact source, target, port and protocol. Do not open `0.0.0.0/0` to fix a path.

### Path checklist

1. Source IP range and identity.
2. Subnet and route.
3. Firewall rule (direction, priority, target).
4. DNS resolution.
5. Destination listener and TLS.
6. IAM at the destination (for Google APIs).

## Identity

- One service account per workload. Do not reuse the default Compute Engine service account.
- Grant the narrowest role on the narrowest resource.
- Prefer attached service accounts (VMs, GKE Workload Identity, Cloud Run revision identity) over exported keys.
- `iam.serviceAccountUser` lets a principal *act as* a service account; treat it as sensitive.
- Workload Identity Federation maps an external identity (GitHub, AWS, OIDC) to Google Cloud without a key.

## Verify

```bash
gcloud compute firewall-rules list
gcloud compute networks subnets describe SUBNET --region REGION
gcloud run services describe SERVICE --region REGION
gcloud container clusters describe CLUSTER --zone ZONE_OR_REGION
gcloud iam service-accounts get-iam-policy SA_EMAIL
```

Record the project, region, rule names and date. A firewall rule existing is not proof the path works; test from the actual source.
