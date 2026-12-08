# Tenancy, region and IAM

Load when you need the OCI scope model, a policy that is more precise than "can we see it", or the boundary between identity domains and compartments.

## Scope model

| Concept | Scope | Practical consequence |
|---|---|---|
| Tenancy | Whole account, root compartment | IAM users, groups, compartments, dynamic groups and policies live here. |
| Compartment | Tenancy-wide, across regions | Policies inherit down the tree; resources are organized and metered here. |
| Region | Subscribed per tenancy | Most resources are regional; a VCN belongs to one region. |
| Availability domain | Within a region | Instances, volumes and DB systems are AD-specific; AD names are tenancy-prefixed. |
| Fault domain | Within an AD | Anti-affinity for instances and databases; three per AD. |
| Realm | Group of regions | A tenancy can only subscribe to regions in its realm. |

Documented compartment limits (2026-12-08): 6,000 per tenancy, 6 nested levels, 90-day retention after deletion. Confirm current limits in the console before designing near them.

## Identity domains and compartments are different axes

- **Compartments** partition *resources* and *authorization scope*.
- **Identity domains** partition *users, groups and identity configuration*. A tenancy can use more than one domain.
- A user in one identity domain can be granted access to resources in any compartment if a policy names that domain's group. Do not assume "separate domain" means "separate resource access".

## Policy anatomy

```
Allow group <group> to <verb> <resource-type> in compartment <path>
Allow dynamic-group <dg> to <verb> <resource-type> in compartment <path>
Allow group <group> to <verb> <resource-type> in tenancy
```

- **Subject**: group, dynamic group, or a specific user; multiple subjects can be comma-separated.
- **Verb**: `inspect` < `read` < `use` < `manage`.
- **Resource-type**: an individual type (`instances`) or a family (`instance-family`, `virtual-network-family`).
- **Scope**: `tenancy` or `compartment <name>`; nested paths use colons (`A:B:C`).
- **Conditions** (optional): restrict by request attributes such as network source or resource tags.

Policies only allow. Access is denied unless a statement grants it, so a missing grant looks like `NotAuthorizedOrNotFound`.

## Least-privilege review

1. Who is the principal, and what is the smallest action they need?
2. Which resource-type covers exactly that action?
3. Which compartment is the narrowest that still works?
4. Is a condition (network source, tag) appropriate, or does it create a false sense of control?
5. Does `manage` on this resource-type also imply policy-write or delete?
6. Is the principal a human group, a workload dynamic group, or break-glass?

Prefer dynamic groups with instance or resource principals for workloads. Keep break-glass access separate, logged and rarely used.

## Region checks

```bash
oci iam region-subscribed list
oci iam availability-domain list --compartment-id <tenancy-ocid>
oci iam region list
```

Availability-domain output is the authoritative mapping for *this* tenancy. One-AD regions are common; multi-AD regions such as Frankfurt, London, Ashburn, Chicago and Phoenix had three ADs when checked on 2026-12-08, but the list changes as Oracle opens regions, so re-check rather than quoting it.

## Compartment design prompts

- One compartment per environment or blast-radius boundary, with shared network and security compartments.
- A `ManagedCompartmentForPaaS`-style compartment may be auto-created by services; do not treat it as user-designed.
- Tag defaults at compartment level reduce untagged resources but do not move tags when a compartment moves.
- Moving a compartment changes which policy applies immediately; moving resources can affect metering and alarms.
