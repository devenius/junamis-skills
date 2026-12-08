# Failure modes

## When to load this reference

Load when a concrete cloud security failure is in front of you: an over-broad role, an open path, an unexpected key change, a logging gap, an unverified control or a suspected exposure. Use it to diagnose and recover; use the main skill for design.

## Diagnosis table

| Failure | Symptom | Likely cause | Recovery |
|---|---|---|---|
| Over-broad role | A workload can act on resources it does not use | Wildcard action or resource, managed policy, inherited group | Narrow to explicit actions and resources, add conditions, re-test denial |
| Privilege escalation path | A principal can grant itself or another principal more access | Permission to create policies, attach roles or pass a role | Remove the grant, add a permissions boundary or guardrail, review the change log |
| Permissive trust | An unexpected external principal assumed a role | Wildcard principal, missing audience or subject condition, stale federation | Restrict the trust, review assumption records, rotate dependent credentials |
| Shared boundary | Production and non-production share an administrator or key | Single account, shared role, shared key | Split the boundary with a migration plan; do not rely on naming |
| Public data store | Objects or rows reachable from the internet | Public grant, ACL, public endpoint, website hosting | Remove the grant, preserve logs, rotate reachable credentials, assess data |
| Public admin port | A management interface answers from the internet | Open firewall rule, public IP, default endpoint | Close to a known source, use private path or identity-aware proxy, review logs |
| Public snapshot or image | A copy of data or an image is shared externally | Snapshot share, public image, copied derivative | Make private, inventory copies, treat embedded secrets as disclosed |
| Unencrypted store | Data at rest has no key or a weaker one than policy requires | Default not enabled, legacy resource, restored copy | Encrypt new data, migrate existing, confirm backups and replicas |
| Key disabled or deleted | Decryption failures across a service | Misconfiguration, destructive automation, departing owner | Stop scheduled destruction where possible, restore from backup, re-encrypt |
| Rotation without effect | Console says rotated but old data still depends on the old version | Rotation mistaken for re-encryption | Plan re-encryption, keep old version until migration completes |
| Audit gap | The event you need was never recorded | Data-plane logging off, short retention, per-account trail | Add the source, extend retention, record the historical blind spot |
| Deletable logs | The workload can delete or modify its own audit record | Log destination in the same account or key | Move to a dedicated archive, restrict delete, add immutability |
| Standing break-glass | Emergency access never removed | No time box, no alert, no review | Remove, alert on future use, require justification and post-use review |
| Stale access | Departed staff or old keys still work | Leaver process missed a layer | Disable identity, remove group membership, revoke sessions and keys, verify |
| Unverified control | A design claims a control that was never read back | Assumption from another provider or an older version | Read the provider state, test the denied path, mark `unverified` until then |

## First response by failure type

**Suspected exposure**

1. Close the path without deleting evidence.
2. Capture policy, access logs and key-use records.
3. Revoke or rotate anything reachable.
4. Assess data and notify the owner.
5. Fix as code and add a guardrail plus detection.

**Suspected identity compromise**

1. Disable the session or credential at the identity provider and cloud boundary.
2. Preserve authentication and control-plane logs.
3. Inventory everything the principal could reach, including keys and trust relationships.
4. Rotate in dependency order, then verify denial of the old credential.
5. Review for persistence: new roles, new trust, new keys, new logging changes.

**Key or encryption incident**

1. Determine whether the key was disabled, deleted, exposed or merely rotated.
2. Stop scheduled destruction; restore where the provider supports it.
3. Identify ciphertext that depends on the affected version.
4. Re-encrypt before retiring anything.
5. Confirm backups, replicas and cross-region copies use a usable key.

## Reporting a blocked review

State:

- which account, policy, key, log destination or network path could not be read;
- which claim is therefore `unverified`;
- the risk that remains while it is unverified;
- the exact access or decision needed to unblock.

Do not fill the gap with a plausible default. "Encryption is probably on" and "the role is probably narrow" are not findings.

## Prevention rules

- Review effective permissions, not one document.
- Treat every trust policy and public grant as a boundary change requiring an owner.
- Name the key owner for every store, including backups.
- Put audit records where the workload cannot delete them.
- Test one denied path and one external request per boundary.
- Give break-glass an expiry, an alert and a reviewer.
- Re-read provider defaults after any major service or region change.

## Sources

- AWS, *Security best practices in IAM*, living — least privilege, guardrails, Access Analyzer — https://docs.aws.amazon.com/IAM/latest/UserGuide/best-practices.html — accessed 2026-12-08.
- AWS, *Rotate AWS KMS keys*, living — rotation versus re-encryption and key destruction risk — https://docs.aws.amazon.com/kms/latest/developerguide/rotate-keys.html — accessed 2026-12-08.
- AWS, *What Is AWS CloudTrail?*, living — audit coverage and retention — https://docs.aws.amazon.com/awscloudtrail/latest/userguide/cloudtrail-user-guide.html — accessed 2026-12-08.
- Google Cloud, *Key rotation*, living — compromise response and re-encryption — https://cloud.google.com/kms/docs/key-rotation — accessed 2026-12-08.
- Google Cloud, *VPC Service Controls overview*, living — perimeter and exfiltration failure modes — https://cloud.google.com/vpc-service-controls/docs/overview — accessed 2026-12-08.
- Microsoft, *What is Azure role-based access control (Azure RBAC)?*, updated 2026-11-26 — additive evaluation and deny assignments — https://learn.microsoft.com/en-us/azure/role-based-access-control/overview — accessed 2026-12-08.
- NIST, *SP 800-207, Zero Trust Architecture*, 2020-08 — https://csrc.nist.gov/pubs/sp/800/207/final — accessed 2026-12-08.
