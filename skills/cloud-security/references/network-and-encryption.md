# Network and encryption

## When to load this reference

Load when you are deciding how a private path is built, why a data store is still reachable, how TLS terminates, which key protects a store, who can decrypt, or what a rotation actually changes. Load when a design says "private" or "encrypted" without an owner or a test.

## Private path decision table

| Requirement | Mechanism family | Verify | Failure to avoid |
|---|---|---|---|
| Reach a provider service without internet | Private endpoint or private service access | DNS resolves privately; public endpoint disabled or unused | Endpoint exists but the public endpoint still answers |
| Reach a service in another account or tenant | Private endpoint service, private link or resource share with explicit principals | Consumer and provider both approve the connection | Open share visible to every account |
| Reach on-premises or another cloud | Dedicated interconnect or site-to-site tunnel | Route symmetry, MTU, failover path | Internet fallback that bypasses inspection |
| Centralize egress | NAT or egress gateway in a shared network account | Which workloads use it, and what happens if it fails | Per-workload public IPs outside the control |
| Inspect east-west traffic | Firewall or inspection VPC with policy | Route tables send the flow through inspection in both directions | Asymmetric routing that skips inspection |
| Restrict admin access | Bastion, session manager or identity-aware proxy | No public admin port; session logged | Jump host with a public IP and a shared key |

Private addressing is not the same as private reachability. Test from outside the intended boundary: an external request to the data store should fail, and a DNS lookup from inside should return the private address.

## Exposure checklist

- Internet gateways, public IPs, load balancers with public listeners, and managed-service public endpoints.
- Object storage: bucket or container policy, object ACLs, public access block, website hosting, signed URL lifetime.
- Databases and caches: public accessibility flag, firewall or security-group rules, snapshot and backup visibility.
- Images, disks and snapshots: public sharing, copied derivatives, embedded credentials or data.
- Logs, metrics and dashboards: public read, public share links, embedded query credentials.
- Metadata and bootstrap: instance metadata service reachability, user data, launch templates, container environment.
- DNS: dangling records to deleted resources, wildcard records, zone transfer.
- Third-party integrations: webhook endpoints, marketplace subscriptions, cross-tenant app consents.

For each finding record resource, data class, who can reach it, how long it has been reachable and the owner. "It was only public for an hour" is an incident question, not a mitigation.

## Encryption at rest

Answer these for every store, including backups, replicas, snapshots, caches, queues and analytics copies:

| Question | Why it matters |
|---|---|
| Is encryption enabled, and is it default or configured? | Defaults differ by service and region |
| Whose key encrypts the data? | Provider-managed, customer-managed or external custody changes who can decrypt |
| What is the key type and algorithm family? | Rotation eligibility and asymmetric limits depend on it |
| Who can use the key, and under which conditions? | Key policy is an authorization boundary independent of data access |
| Does the key live in the same account or region as the data? | A regional disaster can take the key with the data |
| Are snapshots, replicas and backups encrypted with the same or a different key? | Copies are often forgotten |
| What happens to the data if the key is disabled or destroyed? | Destruction is irreversible in most services |

Encryption without key custody is still encryption, but it does not protect against the provider or an account compromise that can use the provider-managed key. Say which threat you are addressing.

## Encryption in transit

- Terminate TLS at a defined point and state what is re-encrypted behind it. "TLS at the edge" does not protect the hop to the database.
- Prefer provider private endpoints and TLS verification, not a disabled certificate check or a pinned but expired certificate.
- For service-to-service traffic, decide between provider identity, mTLS and network policy; network location alone is not authentication.
- Check certificate ownership, renewal automation, chain completeness and expiry alerting.
- Verify the minimum protocol and cipher policy the provider actually enforces, not what the console label suggests.

## Key hierarchy and rotation boundary

| Operation | What changes | What does not change | Risk if misunderstood |
|---|---|---|---|
| Rotate key material | New backing material under the same logical key | Existing ciphertext remains decryptable by the old version | Assumed to re-encrypt data; it does not |
| Rotate a credential | New password, token or secret value | Data and keys are untouched | Old value still valid if not revoked |
| Re-encrypt data | Data is rewritten under the current key version | Old version may remain until retired | Premature destruction makes old data unreadable |
| Create a new key | New key identity, policy and material | Nothing is migrated automatically | Two policies and two rotation schedules to manage |
| Destroy a key version | Material is gone | Nothing can recover data encrypted with it | Permanent data loss |

Practical rules:

- Enable automatic rotation where the provider supports it for the key type; confirm the default period rather than quoting it from memory. AWS defaults eligible customer-managed symmetric keys to annual automatic rotation, but the period is configurable and should be verified against the current allowed range; Google Cloud supports configurable automatic rotation for symmetric keys but not asymmetric keys; Azure Key Vault rotation policy depends on the key type and vault model.
- Record the rotation owner and the evidence that rotation occurred; a console toggle is not evidence until the key metadata shows the new version.
- Give applications time to pick up a new key version, and keep the old version available until re-encryption or expiry is complete.
- Never destroy a key version until you have proven no ciphertext depends on it. Prefer disable first, observe, then schedule destruction.
- For cross-region or cross-account copies, confirm the destination can use the key. Multi-region key designs exist but differ per provider; verify the current feature set.

## Secrets boundary

This reference stops at the boundary. Where a credential is stored, injected, rotated and redacted is `security-secrets`. What matters here:

- Prefer workload identity over a static secret, so there is no long-lived value to rotate.
- If a secret must exist, scope it to one consumer and environment, and know which key service protects the store.
- A secret in instance metadata, user data, a launch template or a container environment is reachable by anything that can read that surface.
- Rotation of a secret and rotation of the key that encrypts the secret store are different operations with different blast radii.

## Sources

- AWS, *What is AWS PrivateLink?*, living — https://docs.aws.amazon.com/vpc/latest/privatelink/what-is-privatelink.html — accessed 2026-12-08.
- AWS, *Rotate AWS KMS keys*, living — https://docs.aws.amazon.com/kms/latest/developerguide/rotate-keys.html — accessed 2026-12-08.
- Google Cloud, *VPC Service Controls overview*, living — https://cloud.google.com/vpc-service-controls/docs/overview — accessed 2026-12-08.
- Google Cloud, *Key rotation*, living — https://cloud.google.com/kms/docs/key-rotation — accessed 2026-12-08.
- Microsoft, *What is Azure role-based access control (Azure RBAC)?*, updated 2026-11-26 — key and resource scope model — https://learn.microsoft.com/en-us/azure/role-based-access-control/overview — accessed 2026-12-08.
- NIST, *SP 800-207, Zero Trust Architecture*, 2020-08 — per-request authorization instead of network-location trust — https://csrc.nist.gov/pubs/sp/800/207/final — accessed 2026-12-08.
