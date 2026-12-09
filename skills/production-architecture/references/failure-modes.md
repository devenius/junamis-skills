# Failure modes

Use this reference when a decision is blocked by something hidden, shared, trusted, unowned or unverified. Each entry gives the symptom, the cause and the recovery.

## 1. Hidden shared fate

- **Symptom:** two supposedly independent services fail together.
- **Cause:** one database, one host, one zone, one provider or one credential behind both.
- **Recovery:** redraw the dependency graph by failure domain, not by service name. Move the shared component, accept the coupling explicitly, or remove one path. Record it in the ADR.

## 2. Trust inferred from topology

- **Symptom:** an application accepts an identity because the request came from "inside".
- **Cause:** reachability was mistaken for authentication.
- **Recovery:** authenticate each hop, strip client-supplied forwarding headers at the edge and re-set them, and test with a forged header. A private network is not an auth factor.

## 3. Ambient authority

- **Symptom:** one credential or role reaches every service and dataset.
- **Cause:** a shared root or admin secret used to avoid per-service setup.
- **Recovery:** enumerate what each service actually needs, create least-privilege identities, rotate, remove the shared secret, and record a break-glass path with audit.

## 4. Data with no owner

- **Symptom:** nobody can say which store is authoritative, or two services write the same table.
- **Cause:** data grew across components without an ownership decision.
- **Recovery:** name one authoritative owner per dataset, define derived copies and invalidation, and document the write protocol. Ambiguity here becomes corruption later.

## 5. Unverified backup

- **Symptom:** backup jobs report success; nobody has restored.
- **Cause:** job status was treated as recovery evidence.
- **Recovery:** restore into a disposable environment, check integrity and usability, record the date and result. Off-host, encrypted and versioned are requirements, not extras.

## 6. Requirement drift

- **Symptom:** the architecture optimizes for a problem the product no longer has.
- **Cause:** no stated requirement and no redesign trigger.
- **Recovery:** restate outcome, load and failure tolerance; re-run selection; supersede the old ADR.

## 7. Redundancy without an operator

- **Symptom:** HA exists but a failover takes hours because nobody is paged or practiced.
- **Cause:** availability was bought without an operating model.
- **Recovery:** define detection, paging, runbook and a failover drill, or remove the HA claim and accept the outage explicitly.

## 8. Unbounded resource

- **Symptom:** disk fills, memory is exhausted, the host stops responding.
- **Cause:** no limits, retention or alerts.
- **Recovery:** set per-service limits, log and data retention, disk alerts with a response, and test the full-disk path.

## 9. Credential sprawl

- **Symptom:** secrets in files, images, history and chat; rotation causes outages.
- **Cause:** no central store and no rotation plan.
- **Recovery:** inventory, move to a secret store, rotate, remove from history and images, and document the rotation procedure. A leaked value is rotated before the file is cleaned.

## 10. Review theatre

- **Symptom:** a design review produces approvals but no evidence.
- **Cause:** checklist without a real system.
- **Recovery:** anchor each review item to an observed fact, a test or an explicit `unverified` with an owner. Stop at the report rather than inventing a pass.

## 11. Unverified claim

- **Symptom:** "it is secure", "it scales", "the backup works" with no evidence.
- **Cause:** confidence substituted for testing.
- **Recovery:** label it unverified, name the test or access that would settle it, and keep the task open.

## 12. Blocked work

When you cannot proceed, report:

- what could not be inspected or tested and why;
- what risk remains while it is unknown;
- which access, decision or artifact would unblock it;
- what was completed and what was not.

Never present an unrun check as passed or an unread system as understood.
