# Preflight and plan

Use this reference before executing any rollback. The goal is to make the action unambiguous, reversible where possible, and explicitly approved.

## 1. Plan format

Write the plan to `docs/releases/rollback-<version>.md` at release time. If it is missing when you need it, write it now and get approval before executing.

```markdown
# Rollback plan — <version> to <target>

Owner: <role>          Approved by: <role>          Date: <date>
Current artifact: <digest / version+checksum / commit+build>
Target artifact: <digest / version+checksum / commit+build>
Target verified good on: <date and evidence>
Expected duration: <minutes>          Observation window: <minutes>

## Preconditions
- Target artifact resolvable: <how verified>
- Schema compatible: <verdict and evidence>
- Configuration compatible: <verdict>
- Approver available: <role>

## Steps
1. <exact action or command> — effect: <...> — reversible: yes/no
2. ...

## Abort condition
Stop and escalate if <condition>.

## Data loss
<what will not be restored, or "none identified, checked against: ...">

## Verification
- <command or check> — expected: <...>
```

Rules:

- Steps are ordered and numbered. A step that cannot be described exactly is not ready.
- Each step names its effect on running traffic.
- The plan states the abort condition, not only the happy path.
- The plan names who approves, not just which team.

## 2. Artifact identity

Resolve, do not assume:

| Platform style | Immutable identity | Trap |
|---|---|---|
| Container registry | Image digest (`sha256:...`) | Tags can be moved or reused |
| Package registry | Version plus integrity hash | Unpublish or dist-tag changes |
| Git-based deploy | Commit SHA plus build number | Branch moved; artifact rebuilt differently |
| Serverless / PaaS | Deployment ID or version | "Previous" may be pruned |
| VM image | Image ID or snapshot | Image rebuilt with the same name |

Check that the target still exists and can be pulled by the deploying identity. Confirm the current deployment matches the version you believe is running — a hotfix deployed outside the pipeline breaks the assumption.

## 3. Preflight checklist

- [ ] Current artifact identity confirmed from the running system.
- [ ] Target artifact identity resolved and fetchable.
- [ ] Target was verified good for this configuration, not only for an older one.
- [ ] Schema compatibility verdict recorded per migration.
- [ ] Data written by the new version is readable by the target, or the loss is documented.
- [ ] Configuration, flags and secrets still match what the target expects.
- [ ] Dependency versions and external API contracts are compatible.
- [ ] Capacity is sufficient for the target's resource profile.
- [ ] Approver identified and available.
- [ ] Verification commands prepared and their expected results written down.
- [ ] Abort condition stated.
- [ ] Communication to responders and stakeholders prepared.

A failed preflight item stops the rollback. It does not become a caveat to proceed anyway.

## 4. The confirmation gate

Require a confirmation that names both ends:

- Accept: "roll back 2.4.1 to 2.4.0", "revert checkout to the 13:40 build", "redeploy digest sha256:… replacing 2.4.1".
- Reject: "yes", "go ahead", "do it", "sounds good", approval of the earlier investigation, or approval given in a previous session.

If the user's confirmation is ambiguous, restate the exact action and ask again. Until then, status is `needs-decision` and no gated step runs.

One confirmation covers one plan. A retry after a failure, a second environment, or a later session needs a new confirmation.

## 5. Gated steps

Treat these as gated every time, even inside an approved rollback:

- deploying or redeploying an artifact;
- changing traffic weights, DNS or load-balancer targets;
- running a migration or a down migration;
- deleting, truncating or restoring data;
- changing a flag that affects production behaviour;
- rolling back a shared library or platform component used by other services.

Before each, state: the exact command, what it changes, what cannot be undone, how you will verify it. Then run it after approval.

## 6. Rollout mechanisms

The mechanism changes the plan, not the gate.

- **Blue/green:** switch traffic back to the retained green environment; confirm its artifact and schema compatibility first, and check that it has not drifted.
- **Canary:** remove the canary from rotation, then redeploy the stable artifact to the remaining capacity; verify before restoring full weight.
- **Rolling:** the orchestrator replaces instances gradually; a rollback is a new rollout of the old template. Watch for mixed-version behaviour during the transition and interface compatibility between versions.
- **Immutable infrastructure:** redeploy the previous image or machine image; confirm attached state and volumes are compatible.
- **Serverless:** repoint to the previous version or alias; confirm environment variables and permissions match that version.

In every case, mixed-version operation is the risk. State whether old and new instances will coexist and whether their contracts are compatible.

## 7. Refusals

Refuse and escalate when asked to:

- force-push, reset a shared branch, move or delete a tag, or delete a release artifact to "roll back";
- run a down migration that the plan does not mark safe;
- skip verification because the deploy "looked fine";
- proceed with a mutable tag as the target identity;
- roll back to a version with a known critical vulnerability without recorded risk acceptance;
- execute on a general "yes" or on approval from an earlier session.

State the reason and the safe alternative. A refusal is a finding in the record, not a failure to help.
