# Egress and storage

Egress and storage are the two cost areas most often omitted from a compute-focused model. Both are path- and policy-dependent: the same bytes cost different amounts depending on zone, region, product and lifecycle rule.

## When to load this reference

Load when data transfer, NAT, CDN, peering, private endpoints or replication appears in a bill; when a storage class, lifecycle rule, snapshot or versioning policy is proposed; or when a network or storage change may shift cost rather than remove it.

## Egress path model

| Path | Cost components to verify | Common surprise |
|---|---|---|
| Instance to instance, same zone | Private IP versus public IP, same subnet or not | Public IP hairpin or a load balancer in the path |
| Instance to instance, cross-zone | Per-GB transfer in each direction, plus any regional product | Replication or chatty service calls across zones |
| Cross-region | Per-GB inter-region transfer, replication and request charges | Backup copies and analytics reads in another region |
| Internet egress | Per-GB outbound, tiering, regional rate, CDN or direct connection | Response size and uncached assets dominate |
| NAT gateway | Per-GB processing plus per-hour charge and data transfer | Container image pulls, package installs and logs through NAT |
| Load balancer | Capacity unit or hourly charge, plus cross-zone data | Idle load balancers and cross-zone routing |
| CDN | Egress from edge, origin fetch, request and invalidation charges | Cache hit ratio below expectation; origin egress replaces edge egress |
| Private endpoint | Per-hour endpoint plus per-GB processed | Many endpoints for many services, each with a fixed fee |
| Peering, transit or interconnect | Port or attachment fee, per-GB transfer, egress to the peer | Asymmetric routing and on-ramp/off-ramp charges |
| Storage replication | Transfer plus request plus storage at the destination | Replication of cold data that is never read |

Inbound traffic is often cheaper or free, but not universally; request charges, protocol handling and cross-zone placement still apply. Verify direction and product in the provider's current network pricing page.

### Egress decision rules

1. Name the source, destination, zone, region and network product for every material flow. "Egress" alone is not a path.
2. Estimate volume from the same period as the bill. Do not apply a new path's rate to an old path's volume without checking that volume is unchanged.
3. Compare the complete path, including NAT processing, load-balancer capacity, endpoint hours and origin fetch. A cheaper per-GB rate can lose to fixed fees at low volume.
4. Check whether the change moves traffic rather than removes it. A CDN can reduce origin egress but add edge and request cost.
5. Check residency, latency and availability before recommending a path change. A cheaper region can violate a data-residency or SLO requirement.
6. Treat a traffic-path change as an architecture and network change; route it to `cloud-architecture`, `cloud-reliability` and the owning platform skill.
7. Verify with the provider's cost allocation view after the change over a full billing period; do not claim the path is cheaper from a rate card alone.

## Storage lifecycle model

| Dimension | Questions | Cost effect |
|---|---|---|
| Data type | Object, block, file, archive, backup, log or snapshot | Different billing units and minimum durations |
| Access pattern | Frequency, recency, retrieval latency tolerance | Drives the viable class or tier |
| Storage class or tier | Hot, cool, cold, archive, infrequent access | Lower storage rate usually means retrieval or minimum-duration cost |
| Minimum duration | Does early deletion or transition incur a charge? | A short-lived object can cost more in a cold class |
| Transition request | Is there a per-object or per-request charge to move? | Many small objects make tiering expensive |
| Retrieval | Per-GB retrieval, request or rehydration fee and latency | Archive is cheap to store, expensive to read |
| Versioning | Noncurrent versions, delete markers, old versions retained | Versioning can multiply stored bytes silently |
| Snapshots and replicas | Incremental or full, retained copies, cross-region copies | Snapshot chains and replicas are separate storage |
| Retention | Legal hold, audit, backup, RPO/RTO | Deletion before the requirement is a control failure |
| Orphaned data | Detached volumes, old images, incomplete multipart uploads | Pure waste, but ownership must be proven first |

### Lifecycle decision rules

- Do not tier data whose access pattern is unknown. Sample access logs or metrics first; a wrong tier adds retrieval cost and latency.
- Include transition request cost and minimum storage duration in the comparison, not only the per-GB storage rate.
- Check the effective date of a new rule: it can apply to existing objects immediately, and billing may change before physical transition completes.
- Preserve at least one tested recovery copy. A lifecycle expiration that removes the only backup is a reliability incident.
- Check versioning and noncurrent-version expiration separately from current-object expiration.
- Check legal hold, compliance retention and cross-account backup access before any expiration.
- Prefer a reversible first step — a report, a tag, a non-production rule — before a production-wide transition or expiration.

## Review checklist

- [ ] Egress paths are enumerated with source, destination, zone, region and product.
- [ ] NAT, load balancer, endpoint, CDN and interconnect fixed fees are included.
- [ ] Volume is measured over a comparable period, not estimated from a rate card.
- [ ] The proposed path was checked for residency, latency and availability.
- [ ] Storage classes are matched to measured access patterns.
- [ ] Minimum duration, retrieval, transition and request charges are included.
- [ ] Versioning, snapshots, replicas and orphaned data are accounted for.
- [ ] Retention, legal hold and restore evidence are confirmed before deletion.
- [ ] The change has an owner and is routed to the executing skill; nothing was changed here.
- [ ] Post-change verification over a full billing period is planned.

## Reporting fields

| Field | Why it matters |
|---|---|
| Path or dataset | Distinguishes one flow or bucket from an aggregate |
| Volume and unit | GB, requests, objects or operations in the billing period |
| Rate basis | Region, tier, contract and effective date |
| Fixed component | NAT hours, endpoint hours, load-balancer capacity |
| Variable component | Per-GB or per-request charge |
| One-time component | Transition, rehydration, migration or dual running |
| Constraint | Residency, latency, retention, RPO/RTO or legal hold |
| Confidence | Measured, modeled or assumed, with the missing evidence |

## Sources

Opened 2026-12-08.

- AWS, *Understanding data transfer charges*: https://docs.aws.amazon.com/cur/latest/userguide/cur-data-transfers-charges.html
- AWS, *Managing the lifecycle of objects*: https://docs.aws.amazon.com/AmazonS3/latest/userguide/object-lifecycle-mgmt.html
- AWS, *Understanding and managing Amazon S3 storage classes*: https://docs.aws.amazon.com/AmazonS3/latest/userguide/storage-class-intro.html
- Microsoft, *Access tiers for blob data*: https://learn.microsoft.com/en-us/azure/storage/blobs/access-tiers-overview
- Google Cloud, *Network pricing*: https://cloud.google.com/vpc/network-pricing
- Google Cloud, *Storage classes*: https://cloud.google.com/storage/docs/storage-classes

Rates, free tiers, minimum durations and tier names vary by provider, region and date. These pages were opened for this revision; no price or data-transfer charge was calculated.
