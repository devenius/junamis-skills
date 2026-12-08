# Scaling and networking

## When to load this reference

Load when you are designing scale rules, estimating quota headroom, or wiring ingress, egress, VNet integration or private endpoints for a compute service.

## Scaling model

Name all five before proposing a configuration:

1. **Trigger** - the metric or event that should add or remove instances (HTTP concurrency, queue length, CPU, schedule).
2. **Minimum** - the idle floor. It sets cost and cold-start behaviour.
3. **Maximum** - the ceiling. It protects cost and the downstream database.
4. **Reaction** - how quickly scale-out and scale-in happen, and the cooldown.
5. **Quota** - the subscription and region limit that could block the maximum.

### Behaviour by model

- **App Service** autoscale is rule-based on a plan; instance ceilings depend on the plan tier. The plan's instances are shared by every app on it.
- **Container Apps** uses KEDA-style rules. Most apps can scale to zero, but apps that scale on CPU or memory cannot. Revisions carry their own replica settings.
- **Functions** scales per plan: Flex Consumption scales per function with a group-level on-demand cap; Premium keeps pre-warmed instances; Dedicated scales manually or by autoscale. Cold start differs by plan.
- **AKS** separates pod autoscaling (HPA) from node autoscaling (cluster autoscaler or node autoprovisioning). Both must have headroom or pods stay Pending.
- **VM Scale Sets** scale by rule or schedule, bounded by the image-specific node limit.

Do not design to a documented maximum without checking the subscription quota. Quotas are per subscription and region and are frequently lower than the platform maximum.

## Networking layers

| Layer | Question | Typical control |
|---|---|---|
| Ingress | Public or private? Which hostnames, TLS and WAF? | Service ingress, Application Gateway, Front Door |
| Egress | Where does outbound traffic leave, and is it inspected? | VNet integration, NAT Gateway, firewall |
| Private endpoint | Which PaaS dependencies should be reachable privately? | Private endpoint plus private DNS zone |
| DNS | Who resolves the service and the private endpoints? | Azure DNS, private DNS zones |
| Hybrid | Is there a site-to-site or ExpressRoute path? | VPN gateway, ExpressRoute |

Key distinctions:

- VNet integration for outbound traffic is not the same as private inbound access.
- A private endpoint makes a PaaS resource reachable privately, but DNS must resolve to it, or clients fall back to the public endpoint.
- Support differs by compute model and plan. Functions, for example, support inbound private endpoints on Flex Consumption, Premium and Dedicated but not on the legacy Consumption plan or Container Apps, while outbound VNet integration differs across plans. Confirm the current matrix rather than assuming.

## Design rules

- Private by default for internal services; justify every public endpoint.
- Set a scale maximum that the database and downstream dependencies can absorb.
- Prefer a fixed egress path when downstream allowlists require a stable IP.
- Test the failure path: what happens when the database is slow, a zone is down, or scale-out hits the quota.
- Record the network and scaling settings you inspected, not the ones you intended.

## Sources

Opened 2026-12-08.

- Microsoft, *Choose an Azure Compute Service* - networking and scalability tables. https://learn.microsoft.com/en-us/azure/architecture/guide/technology-choices/compute-decision-tree
- Microsoft, *Azure Functions Scale and Hosting* - scale limits and networking features per plan. https://learn.microsoft.com/en-us/azure/azure-functions/functions-scale
- Microsoft, *Azure Container Apps overview* - KEDA scaling and scale-to-zero caveat. https://learn.microsoft.com/en-us/azure/container-apps/overview
