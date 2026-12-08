# Audit and response

## When to load this reference

Load when you must prove that an access path is logged, choose retention and immutability, define alerts, or run the containment order for a public exposure or credential leak. Load when a design says "we have logging" and nobody can name the destination, the retention or who can delete it.

## Log-source matrix

| Source family | Typical content | Why it matters | Common gap |
|---|---|---|---|
| Control plane / management API | Resource create, update, delete, policy change | Who changed the boundary | Only per-account, not organization-wide |
| Data plane / object access | Read and write of objects, queues, secrets | Exfiltration and mass access | Disabled by default because of volume and cost |
| Authentication | Sign-in, federation, MFA, token issue | Account takeover and impossible travel | Identity-provider logs kept separately from cloud logs |
| Key use | Encrypt, decrypt, key policy change, disable, delete | Data access through the key | Key logs not centralized with data logs |
| Network | Flow logs, firewall denies, DNS queries | Path and exfiltration evidence | Sampled too aggressively to answer the question |
| Storage and database | Bucket policy, snapshot share, query audit | Public exposure and bulk read | Engine audit not enabled |
| Configuration | Drift, baseline check, policy evaluation | Whether a control stayed in place | Findings expire before review |

The provider's console may offer a short event history. Treat it as a convenience, not an audit record: it is bounded, region-scoped and not tamper-evident. Durable audit needs a trail, sink or equivalent delivered to storage you control.

## Destination design

- **Separate account or project.** The workload must not be able to delete the record of its own compromise. Use a dedicated log archive with restricted write and no routine read.
- **Organization-level where supported.** A per-account trail misses new accounts; an organization trail covers them by default.
- **Immutable retention.** Object lock, retention policy or write-once storage. Confirm the retention period against the incident and legal window, not against storage cost.
- **Encryption with a surviving key.** The log archive's key must not live in the account or region it is meant to observe.
- **Integrity.** Prefer a provider mechanism that detects deletion or modification; record the digest or delivery status.
- **Access.** Read access limited to security and audit roles; every read logged; no shared administrator with the workload.
- **Time.** Record the time source and skew; correlating providers is impossible without it.

## What to alert on

Alert on boundary changes and high-signal identity events, not on every API call.

| Signal | Why | Tuning |
|---|---|---|
| Root, global admin or break-glass use | Rare and high impact | Any use, with a justification path |
| Policy or trust change | Privilege escalation path | Named principal and diff |
| Public access enabled | Immediate exposure | Any new public grant on a sensitive store |
| Key disable, delete or policy change | Data becomes unreachable or exposed | Any change on production keys |
| New principal or new source region | Credential misuse | First-seen, not absolute counts |
| Mass object read or download | Exfiltration | Baseline per principal and data class |
| Logging disabled or destination changed | Covering tracks | Any change to the audit configuration |
| Failed authorization spike | Reconnaissance or misconfiguration | Rate relative to baseline |

Every alert needs an owner, a runbook link and a decision it triggers. An alert nobody acts on is noise with a cost.

## Exposure response order

The order matters more than the speed of the first step.

1. **Stop the exposure, not the evidence.** Remove the public grant, close the rule or disable the endpoint. Do not delete the resource or the logs.
2. **Preserve.** Snapshot the policy, access logs, network logs and key-use records before rotating or cleaning. Record who had access and for how long.
3. **Contain identity.** Revoke sessions and tokens, disable the credential, and rotate anything the exposed path could reach. Revocation before repository or ticket cleanup.
4. **Assess data.** Determine which objects, rows or keys were reachable and whether access occurred. Absence of evidence is not evidence of absence if logging was off.
5. **Notify.** Security owner, data owner and any contractual or regulatory contact. Do not publish details before the owner decides.
6. **Clean.** Remove derivative copies, fix the configuration as code, add a preventive guardrail and a detection.
7. **Verify and review.** Confirm the path is closed from outside, confirm the alert fires, and record the timeline and remaining unknowns.

Do not test an exposed credential against a live service, paste a secret into a ticket, or rewrite history as the first action.

## Evidence quality

| Claim | Minimum evidence |
|---|---|
| "The bucket is private" | Provider policy read-back plus an external request that is denied |
| "Access is logged" | A test event appears in the central destination with the expected fields |
| "The key is rotated" | Key metadata shows the new version and date |
| "The role cannot delete" | A denied attempt with the reason, from the same principal |
| "The path is closed" | A request from outside the boundary fails at the network layer |
| "The log cannot be deleted" | Retention or immutability setting plus a denied delete attempt |

Mark anything not tested as `unverified`, including historical periods when logging was absent.

## Common mistakes

- Centralizing logs into the same account and key as production.
- Enabling control-plane logs and calling the data path covered.
- Setting retention shorter than the detection and investigation window.
- Alerting on volume instead of on the event that changes a boundary.
- Rotating the credential before capturing the access history.
- Deleting the public resource to "fix" it and losing the evidence.
- Assuming the provider's console history is the audit record.

## Sources

- AWS, *What Is AWS CloudTrail?*, living — event history, trails, Lake and organization trails — https://docs.aws.amazon.com/awscloudtrail/latest/userguide/cloudtrail-user-guide.html — accessed 2026-12-08.
- AWS, *Security Pillar — AWS Well-Architected Framework*, living — detection and incident response capabilities — https://docs.aws.amazon.com/wellarchitected/latest/security-pillar/welcome.html — accessed 2026-12-08.
- Google Cloud, *VPC Service Controls overview*, living — audit logging of perimeter access — https://cloud.google.com/vpc-service-controls/docs/overview — accessed 2026-12-08.
- Microsoft, *Azure identity and access management design area*, updated 2026-12-01 — audit logging and nonrepudiation — https://learn.microsoft.com/en-us/azure/cloud-adoption-framework/ready/landing-zone/design-area/identity-access — accessed 2026-12-08.
- NIST, *SP 800-207, Zero Trust Architecture*, 2020-08 — continuous verification and logging — https://csrc.nist.gov/pubs/sp/800/207/final — accessed 2026-12-08.
