# Shared responsibility

Shared responsibility is a per-service allocation of controls, not a slogan. The provider secures the facilities and platform it operates; the customer remains accountable for data, identity, configuration and the evidence that controls work.

## When to load this reference

Load when you must assign controls for a service model, explain why a managed service does not remove a security obligation, prepare an audit answer, or review a design that assumes a control is inherited.

## The two halves

| Half | Meaning | Examples |
|---|---|---|
| Security *of* the cloud | Provider operates, patches and physically secures the infrastructure that runs the service | Facilities, hosts, hypervisor, managed-service control plane, physical network |
| Security *in* the cloud | Customer configures and operates what it puts in the service | Data, identities, access policy, network exposure, application, encryption choices, retention |

The boundary moves with the service. A VM leaves the guest OS to the customer; a managed database takes the OS and engine patching but usually leaves parameter configuration, network access, encryption keys, backup retention and IAM to the customer.

## Control allocation

| Control area | IaaS | PaaS | SaaS |
|---|---|---|---|
| Physical and environmental | Provider | Provider | Provider |
| Host, hypervisor, physical network | Provider | Provider | Provider |
| Guest OS and runtime patching | Customer | Provider, except customer-selected runtime or extensions | Provider |
| Application code and configuration | Customer | Customer | Shared; customer configures the application and access |
| Data classification and handling | Customer | Customer | Customer |
| Encryption and key custody | Customer choice, often customer-managed | Customer choice; service may offer provider or customer keys | Customer choice within the vendor's options |
| Identity and access | Customer | Customer | Customer, often federated to the vendor |
| Network exposure | Customer configures security groups, routes, gateways | Shared; customer configures service firewall, private endpoint and public-access settings | Vendor secures the service edge; customer controls user access |
| Logging, monitoring and audit evidence | Customer | Customer for activity and configuration; provider for platform logs | Customer for usage and access; vendor for platform |
| Backup and recovery | Customer | Shared; customer sets retention, tests restore and owns data recovery | Vendor may back up the service; customer owns data export and retention |
| Compliance evidence | Customer maps inherited controls and fills the gaps | Same, with more inherited controls | Same, with the most inherited controls |

## Inherited, shared and customer-specific

- **Inherited:** the customer inherits a control the provider fully operates, such as physical access control. The customer still needs the provider's attestation or report as evidence.
- **Shared:** both parties implement the control in their own context. Patch management is the classic example: the provider patches infrastructure, the customer patches the guest OS and application.
- **Customer-specific:** only the customer can implement it, such as data classification, tenant access policy, application authorization or the decision to make a bucket public.

An audit answer that says "the provider handles security" fails the customer-specific and shared rows. An answer that claims the customer handles everything ignores inherited controls and duplicates work.

## Questions that expose a bad assumption

1. Which exact service, tier and feature are in scope? The boundary can differ by tier.
2. Who patches the operating system and runtime, and on what cadence?
3. Who holds the encryption key, and who can use it?
4. Who can make the resource public, and is that action logged?
5. Who configures backup, retention and restore, and when was restore last tested?
6. Which logs exist, where are they sent, how long are they kept and who can delete them?
7. Which provider attestations cover the control, and which controls remain for the customer?
8. What happens to the data and access on deletion, export or account closure?

## Evidence rules

- Cite the provider's service documentation and compliance reports for inherited controls; record the document, version or date and the scope.
- Do not claim a control is inherited because the service is "managed". Read the service's section.
- Do not claim a customer control is effective because it is configured. Configuration is not evidence of operation; logs, tests and restore results are.
- Treat provider attestations as coverage for the provider's scope, not for the customer's configuration.
- Record exceptions with an owner, a compensating control and an expiry.

## Common myths

| Myth | Reality |
|---|---|
| "Managed means secure." | Management shifts operations, not accountability for access, data and configuration. |
| "The provider encrypts at rest, so keys are handled." | Key ownership, rotation and access are separate decisions. |
| "The provider backs up the service, so we can restore." | Retention, restore scope and customer data export remain customer decisions. |
| "Network security is the provider's job in PaaS." | The provider secures the platform edge; the customer configures private endpoints, firewalls and public access. |
| "Compliance certification covers our workload." | Certification covers the provider's service; the customer's configuration must still meet the requirement. |

## Sources

- AWS, Shared Responsibility Model: https://aws.amazon.com/compliance/shared-responsibility-model/ — accessed 2026-12-08.
- Microsoft, Shared responsibility in the cloud: https://learn.microsoft.com/en-us/azure/security/fundamentals/shared-responsibility — accessed 2026-12-08.
- AWS, Well-Architected Framework, security pillar context: https://docs.aws.amazon.com/wellarchitected/latest/framework/welcome.html — accessed 2026-12-08.
- Microsoft, Azure Well-Architected Framework, security pillar: https://learn.microsoft.com/en-us/azure/well-architected/what-is-well-architected-framework — accessed 2026-12-08.
- Google Cloud, Well-Architected Framework, security, privacy and compliance: https://cloud.google.com/architecture/framework — accessed 2026-12-08.
