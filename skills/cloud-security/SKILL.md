---
name: cloud-security
description: "Design and review cloud security boundaries: IAM least privilege, account and tenant isolation, private networking, encryption at rest and in transit, key and secret rotation boundaries, audit logging and public-exposure response. Use when reviewing a role or policy, segmenting accounts, projects or tenants, closing a public bucket, database or endpoint, planning a key rotation, or proving that an access path is logged. Read-only; the user changes IAM, networks and keys."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: cloud
  category: infrastructure-devops
  kind: capability
---

# Cloud security

## Purpose and activation

Outcome: a boundary the team can state and test — who may act, from where, on which resource, under which key, and which log record proves it. The deliverable is an effective-permission inventory, an isolation decision, a private-path and encryption map, a rotation boundary, an audit-coverage matrix and a ranked exposure list with owners.

Activate this skill when:

- A role, policy, trust relationship, service account or managed identity is being created, widened or reviewed.
- Accounts, subscriptions, projects or tenants need separation, or a cross-account/cross-tenant trust is proposed.
- A database, bucket, snapshot, queue, dashboard, metadata endpoint or admin port may be reachable from the internet.
- Data at rest or in transit has no stated encryption owner, key type or rotation answer.
- A key, certificate or credential rotation is requested and the boundary between key material, credential and data re-encryption is unclear.
- Audit logging coverage, retention, immutability or alerting must be proven for a given access path.
- An exposure is reported and someone must decide revocation, containment and evidence order.

### Read-only boundary

This skill inspects and specifies; it does not mutate. It never runs a policy attach, role assumption, key rotation, network change, credential revocation or bucket-policy edit. The user or an approved pipeline executes after review. "Verify" below means reading the provider's own output or the user's recorded result — never an assumption that a control is in place.

## When not to use

- **Application login, sessions, OAuth/OIDC, MFA and token design.** Use `authentication-authorization`, `authentication-oauth-oidc` and `authentication-sessions`.
- **Storing, injecting, redacting or executing credential rotation.** Use `security-secrets`; this skill decides the boundary and cadence, that skill runs the lifecycle.
- **Threat modelling a system or ranking attack paths.** Use `security-threat-modeling`; this skill turns the chosen threats into cloud controls.
- **Terraform/OpenTofu state, plan and apply mechanics.** Use `terraform-changes` and `terraform-state`, with `devops-infrastructure` for the vendor-neutral review; this skill reviews the security intent of the change.
- **Kubernetes RBAC, service accounts, admission and pod hardening.** Use `kubernetes-security`; cluster network policy is `kubernetes-networking`.
- **General network design, routing and DNS from scratch.** Use `networking` (planned); this skill consumes the topology and reviews cloud exposure.
- **Provider billing, commitments and cost of controls.** Use `cloud-cost`.
- **An active intrusion or credential abuse.** Use `reliability-incident-response` with `security`; this skill supplies the boundary facts and revocation targets.
- **Compliance certification or legal data-residency conclusions.** Use `security-auditing` for evidence and escalate the legal question; do not certify.

## Project discovery

Cloud APIs, IAM policy languages, key services and logging defaults change continuously. Record the provider, account or organization, region, IAM model and key service before giving version-specific advice. Do not reuse a policy pattern from another provider.

| Area | Evidence to collect |
|---|---|
| Provider and scope | Provider, account/subscription/project IDs, organization or tenant, regions, environments and the boundary under review. |
| Identity model | Workforce identity provider, federation, workload identity, service accounts, managed identities, long-lived keys, break-glass accounts. |
| Policy model | Identity policies, resource policies, organization guardrails, permission boundaries, deny rules, conditions, inheritance and evaluation order. |
| Tenancy | Account/project per environment or workload, shared services, cross-account trust, third-party access, resource sharing. |
| Network | VPC/VNet layout, public and private subnets, routes, NAT, firewalls or security groups, private endpoints, peering, inspection, egress. |
| Encryption | Which stores are encrypted, with whose key, key type and custody, rotation status, who can decrypt, and any unencrypted path. |
| Keys and secrets | Key service, key rings/vaults, key policies, secret store, secret consumers and the current rotation mechanism. |
| Audit | Control-plane, data-plane, authentication, key-use, network and storage access logs; destinations, retention, immutability and alerting. |
| Exposure | Internet gateways, public IPs, public buckets or objects, public snapshots, managed-service public endpoints, admin ports, metadata access. |
| Constraints | Residency, regulator, contractual controls, latency budget, existing exceptions and the owner who accepts residual risk. |

If the account, policy model or key custody cannot be established, stop at a review of intent and mark the control `unverified`.

## Workflow

1. **Freeze the scope.** Name the provider, account or tenant, region, environment and the exact access path under review. Distinguish production from non-production and human from workload identity.
2. **Inventory principals and effective permissions.** Enumerate users, groups, roles, service accounts, managed identities, service-linked roles and third parties. Read the *effective* policy — identity plus resource plus guardrails plus deny — not one document in isolation.
3. **Apply least privilege in the provider's own terms.** Start from the task, derive the minimal action set on the narrowest resource, add conditions on network, time, tag or principal, and remove standing access that activity does not justify. Use the provider's last-accessed or policy-generation evidence where it exists.
4. **Separate duties and tenancy.** Put environments and trust levels in separate accounts, subscriptions or projects. Keep security tooling, log archive and key administration out of the workload boundary. Prefer one workload per boundary over one shared account with naming conventions.
5. **Design private paths.** Place data stores and admin interfaces in private subnets, use the provider's private endpoint or private service access mechanism, restrict egress, and verify DNS resolves to the private path. A private subnet is not a control if a public endpoint still exists.
6. **State encryption for both states.** For every store and every hop, name the algorithm family, key owner, key type, rotation mechanism and who can decrypt. Default to provider-managed encryption only when the threat model accepts the provider holding the key.
7. **Draw the rotation boundary.** Distinguish three different operations: rotating key material, rotating a credential, and re-encrypting data. Say which one the request needs, what becomes unreadable if a key is disabled or destroyed, and what overlap the change requires.
8. **Make the audit path provable.** Enable control-plane logging at the organization level where the provider supports it, add data-plane and key-use logging for sensitive stores, centralize to an account the workload cannot delete, set retention, and alert on the events that matter — root or break-glass use, policy changes, key disable/delete, public-access changes, mass object access.
9. **Hunt public exposure.** Enumerate internet-reachable resources from the provider's inventory, not from memory. Test one denied path per boundary. Treat public snapshots, public AMIs/images, open managed-service endpoints and public log buckets as findings even when the primary resource is private.
10. **Prepare response before the incident.** Define who can revoke a role, disable a key, remove a public grant and preserve logs; confirm that the log store survives the compromise it records. Write the order: contain, preserve evidence, revoke or rotate, then clean. When harm is actively ongoing, stop the harm first, then preserve what remains.
11. **Report and hand off.** Give the boundary map, the effective-permission finding list, the exposure ranking, the audit gaps, the exact change the user must make, and what remains unverified.

### Least-privilege ladder

| Level | Grant shape | Use when | Risk |
|---|---|---|---|
| Task-scoped | Specific actions on specific resources, with conditions | Normal workload and operator access | Low, but needs maintenance |
| Role-scoped | A provider predefined role whose documented permissions match the job | Starting point for a known job function | May include unused permissions |
| Broad managed | A managed policy or basic role covering a service family | Exploration only, time-boxed | Hidden privilege; must be narrowed |
| Administrative | Organization or account administrator | Break-glass with approval and alerting | Full blast radius; never standing |
| Root or global admin | Unrestricted account owner | Recovery only, offline or strongly gated | Catastrophic if misused |

### Exposure triage

| Finding | Immediate question | Default response |
|---|---|---|
| Public object or bucket | Does the object contain data, and is the grant intentional? | Remove public grant, check access logs, rotate any exposed credential |
| Public database or admin port | Is there any network control in front of it? | Close to known CIDR, private endpoint, bastion or identity-aware proxy |
| Public snapshot or image | What does it contain, and who copied it? | Make private, inventory derivative copies, treat secrets as disclosed |
| Wide cross-account trust | Which principal, which condition, which external account? | Narrow principal and add source-account, audience or MFA conditions |
| Unencrypted store or volume | Whose key would be required, and can it be added in place? | Encrypt new data first; plan migration for existing data |
| Logging gap | Which path is invisible, and for how long? | Add the missing log source before claiming detection |

## Correctness and security

- **Effective permission, not intended permission.** Intersect identity policy, resource policy, organization guardrail, boundary and explicit deny. A permission granted in one place can be removed in another; a permission "not granted" can still arrive through group nesting or a wildcard.
- **Wildcards are a finding until proven otherwise.** `*` action, `*` resource or an unconstrained principal is acceptable only with a written reason, a condition and review. Check service-linked and default roles too.
- **Trust policy is the real boundary.** For role assumption and workload federation, restrict the issuer, audience, subject and source account. A permissive trust policy defeats a narrow permission policy.
- **Isolation is structural.** Separate accounts or projects for production, non-production, security tooling and log archive, with organization-level guardrails. Names and tags are not isolation.
- **Private means no alternate path.** Private endpoints, private DNS and egress controls are only effective if public endpoints, public IPs and default internet routes are closed. Test from outside the boundary.
- **Encryption must name the key owner.** "Encrypted" without key custody is incomplete. Customer-managed keys add control and operational risk: losing or disabling the key can make data unreadable. Provider-managed keys are acceptable when the threat model says so.
- **Rotation is not re-encryption.** Rotating key material usually leaves existing ciphertext decryptable by the old version; re-encrypting is a separate data operation. Destroying a key version still in use causes permanent loss.
- **Secrets in metadata and user data.** Instance metadata, container environment, launch templates and bootstrap scripts are common disclosure paths. Prefer workload identity over embedded credentials.
- **Audit logs are a target.** Put the log destination in a separate account or project with restricted write and delete, object-lock or equivalent immutability, and its own key. A log the workload can delete is not evidence.
- **Version-dependent.** Policy evaluation order, condition keys, default encryption, key-rotation eligibility and log categories differ by provider, service and plan. Read the detected provider's current documentation.

## Performance and operations

- Policy evaluation and key-service calls add latency and a dependency. Cache authorization decisions only with a bounded TTL; a key service outage is an availability event, not only a security one.
- Centralized logging, data-plane events and network flow logs have volume and cost. Sample where the provider supports it, but never sample the events you would need as evidence.
- Private endpoints and inspection appliances change throughput, route symmetry and failure behavior. Measure the path after the change, not only the policy.
- Break-glass access needs a named owner, a time box, alerting and a post-use review. Standing administrator access is an operational and security failure.
- Keep an access-review cadence tied to joiner/mover/leaver events and to unused-permission reports; a quarterly review that nobody signs is theatre.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Over-broad role | A workload role can read or delete resources it never uses | Narrow actions and resources, add conditions, re-test the denied path |
| Permissive trust policy | Any principal from an external account can assume the role | Restrict issuer, audience, subject and source account; review assumption logs |
| Shared account | Production and test share a boundary and an administrator | Split accounts or projects; migrate with a plan, not a rename |
| Public bucket or database | Internet-reachable data or admin port | Remove the grant, preserve logs, rotate exposed credentials, notify the owner |
| Unencrypted snapshot | A copy of data exists outside the encrypted store | Make private, encrypt, inventory copies, treat as disclosure |
| Key disabled or deleted in use | Decryption failures and data loss | Stop deletion where the provider allows, restore from backup, re-encrypt |
| Rotation mistaken for re-encryption | Old ciphertext still tied to an old key version | Plan a re-encryption pass before retiring the version |
| Audit gap | The event you need was never logged or has expired | Add the source, extend retention, state the historical blind spot |
| Public log archive | Audit evidence is readable or deletable by the workload | Move to a dedicated account, restrict access, add immutability |
| Standing break-glass | Emergency access is permanent and unmonitored | Time-box, alert, review, remove after use |
| Stale access | Departed staff or unused keys retain access | Remove on the leaver event; review unused permissions on a cadence |

When blocked, report which account, policy, key or log could not be read, the risk that remains and the access or decision needed. Never state that a policy change, revocation, restore or query ran unless the user produced the result.

## Verification and completion criteria

These are checks for the user or pipeline to run; record the command, account, region and result.

- **Effective permissions:** read back the policy as the provider evaluates it for the specific principal and resource; include guardrails and explicit deny.
- **Denied path:** attempt one action the principal must not perform and confirm denial, with the reason.
- **Trust:** inspect the role or workload-identity trust for issuer, audience, subject and source-account conditions.
- **Isolation:** confirm the production boundary has no shared administrator, key or log destination with non-production.
- **Private path:** confirm the data store has no public endpoint, that DNS resolves privately, and that an external request fails.
- **Encryption:** for each store, record key type, owner, rotation status and who can decrypt; confirm in-transit enforcement.
- **Rotation boundary:** state whether the task rotates key material, a credential or data, and what overlap and rollback exist.
- **Audit:** confirm the relevant event appears in the central destination with the expected retention and that the workload cannot delete it.
- **Exposure inventory:** reconcile internet-reachable resources against the provider's inventory rather than a manual list.

Complete when every in-scope principal has an effective-permission finding, every store has an encryption and key-ownership answer, every public path is closed or explicitly accepted by an owner, audit coverage is proven for the reviewed paths, and the remaining changes are listed with the person who will execute them.

## Related first-party skills

Load only the boundary in scope; do not turn one policy review into a platform migration.

- `cloud` — family entry point for provider, account and region model.
- `cloud-architecture` — topology and service selection that this skill secures.
- `cloud-reliability` — failure domains, backups and recovery when a control change affects availability.
- `cloud-cost` — cost of logging, key operations, private endpoints and retained data.
- `security` — risk framing and disclosure rules.
- `security-secrets` — credential storage, injection, rotation execution and redaction.
- `security-secure-design` — isolation, least privilege and fail-closed defaults.
- `security-threat-modeling` — which attack paths matter before choosing controls.
- `security-auditing` — independent evidence review, severity and retest.
- `authentication-authorization`, `authentication-oauth-oidc` — application roles, scopes and token design.
- `devops-infrastructure` — reviewable infrastructure change and apply ownership.
- `terraform-*` — plan, state and module mechanics for the change.
- `kubernetes-security` — cluster RBAC, admission and workload identity; `kubernetes-networking` for in-cluster policy.
- `observability`, `observability-logging` — log pipeline, retention and alert routing.
- `reliability-incident-response` — containment when access is being abused.
- `database` — engine-level encryption, roles and grants.

## External recommendations

None. Cloud IAM, network and key services change frequently, and no external recommendation can carry the account, tenant and approval context. The first-party fallback is this skill and its references. Do not paste third-party policy bundles, hardening scripts or benchmark content into the repository; cite the benchmark edition and verify it against the detected provider.

## Sources

- AWS, *Security best practices in IAM*, living — federation, temporary credentials, least privilege, guardrails, Access Analyzer. https://docs.aws.amazon.com/IAM/latest/UserGuide/best-practices.html — accessed 2026-12-08.
- AWS, *Security Pillar — AWS Well-Architected Framework*, living — identity, data protection, network and detection capabilities. https://docs.aws.amazon.com/wellarchitected/latest/security-pillar/welcome.html — accessed 2026-12-08.
- AWS, *Organizing Your AWS Environment Using Multiple Accounts*, 2025-04-30 — account as an isolation boundary. https://docs.aws.amazon.com/whitepapers/latest/organizing-your-aws-environment/organizing-your-aws-environment.html — accessed 2026-12-08.
- AWS, *Rotate AWS KMS keys*, living — automatic, on-demand and manual rotation; rotation is not re-encryption. https://docs.aws.amazon.com/kms/latest/developerguide/rotate-keys.html — accessed 2026-12-08.
- AWS, *What is AWS PrivateLink?*, living — private access without internet gateway or public IP. https://docs.aws.amazon.com/vpc/latest/privatelink/what-is-privatelink.html — accessed 2026-12-08.
- AWS, *What Is AWS CloudTrail?*, living — event history, trails, Lake, organization trails. https://docs.aws.amazon.com/awscloudtrail/latest/userguide/cloudtrail-user-guide.html — accessed 2026-12-08.
- Microsoft, *Azure identity and access management design area*, updated 2026-12-01 — landing-zone identity, separation of duties. https://learn.microsoft.com/en-us/azure/cloud-adoption-framework/ready/landing-zone/design-area/identity-access — accessed 2026-12-08.
- Microsoft, *What is Azure role-based access control (Azure RBAC)?*, updated 2026-11-26 — principal, role definition, scope and additive evaluation. https://learn.microsoft.com/en-us/azure/role-based-access-control/overview — accessed 2026-12-08.
- Google Cloud, *IAM overview*, living — principals, roles, allow policies, inheritance, deny policies and conditions. https://cloud.google.com/iam/docs/overview — accessed 2026-12-08.
- Google Cloud, *VPC Service Controls overview*, living — service perimeters and data-exfiltration control. https://cloud.google.com/vpc-service-controls/docs/overview — accessed 2026-12-08.
- Google Cloud, *Key rotation*, living — automatic rotation, asymmetric limits and re-encryption. https://cloud.google.com/kms/docs/key-rotation — accessed 2026-12-08.
- NIST, *SP 800-207, Zero Trust Architecture*, 2020-08 — per-request authorization rather than network-location trust. https://csrc.nist.gov/pubs/sp/800/207/final — accessed 2026-12-08.
- CIS, *CIS Benchmarks list*, living — AWS Foundations 7.1.0, Azure Foundations 7.0.0 and Google Cloud Platform Foundation 5.0.1 listed at access. https://www.cisecurity.org/cis-benchmarks — accessed 2026-12-08. Pointer only; confirm the current edition and do not bundle benchmark content.

Provider defaults, condition keys and log categories change. Confirm the detected provider's current documentation before making a version-dependent claim. No policy, key or network change was executed for this revision.

## Reference map

| File | Load when |
|---|---|
| [IAM and tenancy](references/iam-and-tenancy.md) | You are reviewing effective permissions, trust policy, isolation or access review. |
| [Network and encryption](references/network-and-encryption.md) | You need private-path design, TLS, key hierarchy, rotation boundary or re-encryption. |
| [Audit and response](references/audit-and-response.md) | You must prove logging coverage, set retention or run an exposure response. |
| [Failure modes](references/failure-modes.md) | A public path, over-broad role, key loss or audit gap is in front of you. |
| [Sources](references/sources.md) | You need the dated register or the provider and standard boundaries. |
