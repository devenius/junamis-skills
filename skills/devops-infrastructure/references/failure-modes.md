# Failure modes

Infrastructure incidents are usually state, identity, network or ordering failures. Stabilise the target, preserve evidence, and do not run a destructive "fix" before the cause is known.

## When to load this reference

Load when a plan, apply, state operation or drift finding has gone wrong, or when you must define the recovery path before approving a risky change.

## First response

1. **Stop writes.** Cancel queued runs, pause the pipeline and prevent a second operator or automation from touching the same state and account.
2. **Freeze the target.** Record tool and version, state backend and workspace, account/subscription/project, region, commit and the exact command that ran.
3. **Preserve evidence.** Save plan output, apply logs, state version or backup, lock ID, timestamps and the provider request IDs. Redact secrets.
4. **Classify the failure.** State, identity, network, provider, quota, ordering or partial apply.
5. **Choose containment.** Roll back, forward-fix, restore state, or leave the system stable while investigating. Do not guess.
6. **Escalate.** Security exposure and data loss need the security and incident owners, not only the infrastructure reviewer.

## Triage table

| Symptom | Likely cause | First action | Do not |
|---|---|---|---|
| Plan cannot read state | Credentials, backend policy, wrong workspace or network path | Verify identity and backend target with read-only calls | Disable locking or switch accounts to "make it work" |
| Lock acquisition fails | Another run is active or a stale lock remains | Identify the lock holder and confirm no writer | Force-unlock a lock you do not own |
| Apply fails partway | Provider error, quota, dependency or permission | Inspect state and real objects; fix cause; re-plan | Blindly retry, delete resources or hand-edit state |
| Plan wants to replace a database | Immutable attribute changed | Stop and design migration or coexistence | Approve because the plan is green or the summary is small |
| Plan destroys unrelated resources | Wrong workspace, module refactor or removed configuration | Stop; compare state, configuration and target | Apply with `-target` to "limit" the damage |
| New public CIDR or bucket policy | Over-broad rule, default VPC or copied module | Block the apply; narrow and add a policy check | Treat it as a connectivity fix |
| IAM policy widened to `*` | Permission error "fixed" by expansion | Reduce to specific actions/resources/conditions | Accept wildcard because it unblocks the pipeline |
| Secret appears in output or state | Sensitive value in variable, plan, log or module | Stop, redact, rotate, restrict access | Paste the value into a ticket or prompt |
| Provider behavior changed after upgrade | Unpinned provider or new default | Pin back, read changelog, test upgrade separately | Re-apply until the diff disappears |
| Console change appears in plan | Manual drift | Classify and reconcile or codify | Destroy the resource to silence the diff |
| Repeated timeout or throttling | Provider rate limit, large graph, low parallelism | Reduce scope, split state, retry with backoff | Raise parallelism without measuring |
| Quota or limit error | Capacity or service quota | Request the specific increase with owner | Retry indefinitely or widen permissions |

## Playbooks

### State loss or corruption

- Stop all writers. Check backend versioning, snapshots, run history and operator copies.
- Restore the newest verified state version into an isolated location first, then compare with real objects.
- Plan against the restored state before allowing writes.
- If no backup exists, inventory real objects and reconstruct carefully; importing every object is not automatically correct.
- Add versioning, retention, locking and a restore test to prevent recurrence.

### Stateful replacement

- Identify the exact attribute that forces replacement and whether it can be changed in place.
- Check for snapshots, backups, replication and a restore test. A snapshot that has never been restored is not proven.
- Choose: in-place change, rename or move, create-new-and-cut-over, restore-into-new, or accepted downtime.
- Prove old and new can coexist: capacity, DNS/TTL, connection strings, data sync, credentials and monitoring.
- Record what cannot be rolled back after the cutover.

### Public exposure

- Treat internet-reachable administration, databases, buckets and internal services as a security finding.
- Confirm the actual effective rule and path, not only the configuration text: public IP, route, security group, NACL, load balancer scheme, bucket policy and DNS.
- Block the apply or revert the change through the approved path.
- Narrow to specific peers or a private endpoint; add logging and a policy check.
- If data may have been exposed, preserve access logs and involve the security owner.

### Over-broad identity

- Identify the principal, trust policy, permission policy, session and what it can reach.
- Remove wildcard actions/resources and long-lived keys; separate plan and apply.
- Check for use from unexpected accounts, regions, times or IP ranges.
- Rotate any credential that may have been exposed; review dependent roles and policies.
- Re-test with the narrowed role before restoring the pipeline.

### Secret leakage

- Revoke or rotate first; cleaning the repository is later.
- Do not repeat the value, test it against a live service, or paste it into a scanner.
- Find every emitter: variables, state, saved plan, logs, CI output, module defaults, user data, tags and tickets.
- Preserve non-secret evidence and record location, type and exposure window.
- Restrict state and plan access, then re-test redaction with a synthetic canary.

### Provider or module drift

- Pin the provider and module versions and commit the dependency lock file.
- Read the provider changelog for schema, default and deprecation changes.
- Reproduce the diff in non-production with the same version.
- Test the upgrade as its own change; do not combine it with a functional change.
- If a third-party module changed, review its source and license before accepting the new behavior.

### Blast radius

- Stop if one state or account contains production and non-production, or multiple teams' resources.
- Split state by environment and lifecycle; add account-scoped approval and separate identities.
- For an in-flight change, reduce the change set; do not use `-target` as a permanent substitute for structure.
- Record which resources share fate and who owns each.

### Partial apply and ordering

- A failed apply may have created, changed or deleted some objects. Inspect state and the real system.
- Fix the cause before re-planning. A retry against a half-applied graph can duplicate or destroy.
- Check dependency ordering, eventual consistency, provider read-after-write behavior and quota.
- If the tool cannot represent the dependency, add an explicit dependency or split the change.

## Recovery evidence

Record:

- what failed and the exact command, tool version and target;
- what state and real objects exist now;
- what was restored, reverted or left in place;
- what data may be lost and what backup proves otherwise;
- what access or approval is still needed;
- what preventive control was added (lock, policy, pin, protection, test);
- what remains unverified.

## Sources

- HashiCorp, Terraform state locking, `force-unlock`, import and lifecycle documentation, v1.17.x (latest at access): https://developer.hashicorp.com/terraform/language/state/locking — accessed 2026-12-08.
- HashiCorp, Terraform sensitive data in state and plan: https://developer.hashicorp.com/terraform/language/state/sensitive-data — accessed 2026-12-08.
- OpenTofu, state documentation, v1.13.x (latest at access): https://opentofu.org/docs/language/state/ — accessed 2026-12-08.
- AWS, IAM security best practices: https://docs.aws.amazon.com/IAM/latest/UserGuide/best-practices.html — accessed 2026-12-08.
- AWS, CloudFormation drift detection: https://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/detect-drift-stack.html — accessed 2026-12-08.
