# Isolation, authority and blast radius

## When to load this reference

Load when designing a tenant model, a runtime for untrusted code, a shared database or cache, service credentials, network egress, storage buckets or encryption keys. Use it to choose the weakest isolation that meets the impact requirement, and to state what the chosen boundary does not stop.

## Isolation dimensions

| Dimension | Weakest | Stronger | Stops | Does not stop |
|---|---|---|---|---|
| Tenant data | Shared table with a tenant column | Row-level policy, schema per tenant, database per tenant | Accidental cross-tenant reads when the policy is correct | A query that bypasses the policy or a privileged role |
| Process | Shared process with logical separation | Worker per tenant group, separate service | Memory and crash coupling, some privilege sharing | Kernel or runtime escape, shared filesystem |
| Runtime | Container with a shared kernel | MicroVM, dedicated VM, managed sandbox | Most container escapes and host access | Hypervisor or platform compromise |
| Identity | Shared service account | Workload identity per service, per tenant | A stolen credential used across services | A compromised workload using its own rights |
| Network | Flat private network | Segmented subnets, default-deny policy, egress allowlist | Lateral movement and arbitrary outbound calls | An allowed destination that is itself malicious |
| Browser | Same site with path separation | Separate origin, sandboxed iframe | DOM and cookie access across origins | A compromised origin or a browser 0-day |
| Storage | Shared bucket and prefix | Bucket or prefix per tenant with scoped policy | Cross-tenant object listing and overwrite | A misconfigured policy or a leaked signed URL |
| Encryption key | One key for everything | Per-tenant or per-data-class key, envelope encryption | One key compromise decrypting all data | An authorized decrypt path or a stolen plaintext |
| Queue or cache | Shared namespace | Namespace or topic per tenant, scoped credentials | Cross-tenant message consumption and cache reads | A consumer that trusts message contents |
| Build | Shared runner and cache | Ephemeral runner, isolated cache, separate release identity | Cache poisoning and credential reuse across jobs | A compromised build dependency inside the job |

Do not claim a dimension you have not verified; "container" is not a control.

## Match strength to impact

| Data or capability | Minimum isolation to consider | Notes |
|---|---|---|
| Public, non-personal content | Shared service with tenant-scoped writes | Still authenticate writes and cap resources. |
| Internal business data | Shared service, per-tenant policy, scoped credentials | Cross-tenant read is a high-impact event; test the denial. |
| Personal or regulated data | Per-tenant policy plus per-tenant key or schema; separate backup scope | Retention and deletion must follow every copy. |
| Authentication secrets and signing keys | Separate key store, per-purpose keys, no shared runtime with untrusted code | See `security-secrets` for lifecycle mechanics. |
| Tenant-supplied code or plugins | Process or VM boundary per trust group, no host credentials, restricted egress, CPU/memory/time limits | A shared runtime is acceptable only for a single trust group. |
| Payment, safety or control-plane actions | Separate privileged plane, strong workload identity, approval and audit | Blast radius is measured in money or physical impact. |

Choose the lowest row that covers the data class. If the platform cannot provide it, record the gap as residual risk and add compensating controls; do not silently downgrade the classification.

## Credential scoping

| Scope | Bad | Better | Test |
|---|---|---|---|
| Service | One admin credential shared by API, worker and cron | One workload identity per service, read/write split | A worker cannot call the admin API |
| Tenant | One database role for all tenants | Tenant-scoped role or session variable enforced by row policy | Tenant A cannot read or write tenant B |
| Operation | Broad `*` permission | Named operations and resources; no wildcard | Permission diff has no `*` |
| Time | Long-lived static key | Short-lived token from workload identity or OIDC | Token expires and renewal is audited |
| Environment | Production key available in staging | Separate accounts, keys and roles per environment | Staging credential fails against production |
| Human | Shared admin login | Named identity, MFA, short elevation, approval | Audit shows the human and the approver |

A shared credential turns one bug into a boundary breach; state any interim control and expiry.

## Network and egress

- Default-deny ingress and egress; allow only named destinations, ports and protocols.
- Treat the metadata service, control-plane API, database and admin endpoints as sensitive destinations, not as "internal".
- Block access to link-local and instance-metadata addresses from workloads that do not need them.
- Require authentication and authorization on service-to-service calls even inside a private network.
- Log denied egress; an unexpected outbound attempt is a detection signal.
- Separate build, runtime and management networks. A build job that can reach production is a supply-chain path.

## Storage and keys

- One bucket or prefix per tenant, or a policy that enforces the tenant prefix on every operation; test list, read, write and delete.
- Encrypt with per-tenant or per-data-class keys where the impact of one key compromise is unacceptable.
- Ensure backups, replicas, caches, search indexes and analytics copies inherit the same tenant boundary and deletion obligation.
- Do not put secrets or personal data in object names, cache keys or log fields.

## Blast radius

Ask these questions for every shared component:

1. If this component is compromised, which tenants, data classes and capabilities are reachable?
2. Can one credential be revoked without stopping every service?
3. Does one tenant's load or failure degrade another tenant?
4. Is the shared cache or queue keyed by tenant, and can a key collision cross the boundary?
5. Does a single administrator or key holder have unreviewed control of the whole plane?
6. Can the dangerous feature be disabled without a deploy, and who can do it?
7. Is the backup or disaster-recovery path as isolated as the primary path?

## Cost and operational trade-off

| Choice | Benefit | Cost | Use when |
|---|---|---|---|
| Shared service, tenant column | Simple, cheap, fast to operate | One policy bug can cross tenants | Data impact is low and policy is tested |
| Cell or shard per tenant group | Limits blast radius and noisy-neighbor effects | Routing, migration and capacity complexity | A group of tenants has higher impact or load |
| Dedicated database or key per tenant | Strong data separation and revocation | Many resources, schema migration and cost | Regulated or high-value tenant data |
| Dedicated runtime per tenant | Strong code isolation | Cold starts, image sprawl, patching | Untrusted code or hostile tenants |
| Dedicated account or cluster | Strongest boundary | Highest operational cost | Safety-critical or contractual isolation |

Over-isolation is a real failure: a cluster per tenant that nobody can patch or monitor is less secure than a well-tested shared service with scoped credentials.

## Escape tests

- [ ] Tenant A requests tenant B's object by identifier and receives not-found or denial, not the object.
- [ ] A missing tenant claim is rejected before any query.
- [ ] A workload uses its own identity and cannot call an API outside its role.
- [ ] A job or webhook path enforces the same policy as the HTTP path.
- [ ] Egress to an unlisted host is denied and logged.
- [ ] A cache or queue key from tenant A cannot read tenant B's entry.
- [ ] A signed URL expires and cannot be reused after revocation.
- [ ] A key from one data class cannot decrypt another class.
- [ ] A tenant-supplied plugin cannot read host credentials, the metadata service or another tenant's files.
- [ ] A single compromised service can be revoked without taking down the rest.

## Sources

- NIST SP 800-160 Vol. 1 Rev. 1, *Engineering Trustworthy Secure Systems*, November 2022 — <https://csrc.nist.gov/pubs/sp/800/160/v1/r1/final>. Accessed 2026-12-07.
- NIST SP 800-207, *Zero Trust Architecture*, August 2020 — <https://csrc.nist.gov/pubs/sp/800/207/final>. Accessed 2026-12-07.
- NIST SP 800-53 Rev. 5, AC and SC control families, September 2020 with updates — <https://csrc.nist.gov/pubs/sp/800/53/r5/upd1/final>. Edition referenced; confirm the current update.
- OWASP ASVS 5.0.0, published 2025-05-30 — <https://owasp.org/www-project-application-security-verification-standard/>. Accessed 2026-12-07.
- CWE-1188, *Initialization of a Resource with an Insecure Default*, CWE 5.0, updated 2026-10-28 — <https://cwe.mitre.org/data/definitions/1188.html>. Accessed 2026-12-07.
