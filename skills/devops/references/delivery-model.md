# Delivery model

Use this reference when you need to assemble a delivery path or review one that exists. It is provider-independent: map each concept to the project's actual CI, artifact store and deployment platform rather than assuming a product.

## 1. Artifact identity

A delivery path is only as trustworthy as its ability to answer "what exactly is running?"

| Identity | Strength | Failure mode |
|---|---|---|
| Mutable tag such as `latest`, `stable` or a branch name | Convenient for humans | The same name can resolve to different bytes later |
| Version string from a manifest | Good for packages and traceability | Can be reused or published from an unrecorded build |
| Commit SHA | Ties code to source | Does not capture build inputs, dependencies or build configuration |
| Content digest (image or archive) | Identifies exact bytes | Must be recorded and read back at runtime |
| Signed provenance attestation | Ties artifact to builder and inputs | Only useful if verification is enforced |

Rules:

1. Build once, produce one immutable artifact, and promote that artifact through environments. Do not rebuild the same version for each environment.
2. Record the digest and the source commit in the deployment record. A version number alone is not enough when the artifact can be rebuilt.
3. Read the identity back from the running system where the platform exposes it. Compare it with the intended release; a mismatch means the old version is still serving or the wrong artifact was deployed.
4. Retain the previous known-good artifact for at least the rollback window. State the retention period and where it lives.
5. Treat build arguments, base images and pinned dependencies as part of the artifact identity. Two builds with different inputs are different artifacts even with the same version.

## 2. Environment model

Name environments by purpose, not by vague labels.

| Environment | Purpose | Data rule | Access rule |
|---|---|---|---|
| Local | Fast iteration | Synthetic only | Developer-controlled |
| Preview or ephemeral | Per-change review | Synthetic or anonymized | Reviewers and author |
| Integration or staging | Production-like verification | Synthetic or masked; never uncontrolled copies of production personal data | Delivery team, audited |
| Production | Real users | Real data under policy | Least privilege, approved changes only |
| Recovery or disaster-recovery | Restore and failover drills | Restored or synthetic | Restricted, exercised on a schedule |

For each environment record: URL or entry point, artifact source, configuration source, secret source, data classification, promotion order, owner and change window. "Staging" that differs materially from production is a test environment, not a production rehearsal.

## 3. Stages and gates

A minimal path has these stages. Adapt names; keep the evidence.

| Stage | Entry condition | Check | Evidence retained | Gate owner |
|---|---|---|---|---|
| Change | Reviewed commit on a protected branch | Review, lint, unit tests | Commit SHA, review approval | Reviewer |
| Build | Change accepted | Reproducible build, dependency and artifact scan | Build log, artifact digest, inputs | Build owner |
| Verify artifact | Artifact produced | Integration or contract tests, signature or provenance where used | Test report, verification result | Quality owner |
| Approve release | Artifact verified | Version, changelog, compatibility and rollback record | Release candidate record | Release owner |
| Deploy to non-production | Approved artifact | Apply or rollout succeeds; smoke checks pass | Deploy log, smoke evidence | Delivery owner |
| Approve production | Non-production evidence accepted | Change window, risk acceptance, on-call awareness | Approval record | Change owner |
| Deploy to production | Approval present | Rollout within stop criteria | Deploy marker, artifact identity | Operator |
| Verify production | Deploy complete | Read-only health, version and smoke checks | Timestamped evidence | Verifier |
| Close or roll back | Verification result | Pass and monitor, or revert | Outcome, follow-up actions | Incident or release owner |

Do not add a gate without a decision it can block. A gate that everyone rubber-stamps is worse than no gate because it hides where judgment actually happens.

## 4. Change classification

| Class | Examples | Default handling |
|---|---|---|
| Reversible application change | Stateless service code, UI copy, feature-flagged behavior | Standard gates; canary or rolling rollout; rollback by artifact |
| Configuration change | Environment variable, timeout, feature flag, routing rule | Review the effective value, stage it, keep the previous value |
| Schema or data change | Migration, backfill, index, retention rule | Expand/contract, rehearsal, explicit data-loss statement |
| Infrastructure change | Network, identity, cluster, managed service | Plan or diff, blast-radius review, staged apply |
| Access or permission change | CI role, production role, secret scope | Least privilege, separate approval, audit trail |
| Irreversible change | Destructive migration, data deletion, key destruction, public contract removal | Separate approval, backup or accepted loss, no automatic rollback claim |

Classify before choosing a tool. A reversible-looking pipeline step that deletes data is an irreversible change.

## 5. Delivery plan record

Keep the plan short enough to review:

```markdown
# Delivery plan: <change>

## Outcome
What user-visible or operational result this delivery produces.

## Artifact
Source commit, build inputs, digest or version, artifact location, retention.

## Environments
Promotion order, URLs, configuration and secret sources, data classification.

## Gates
Stage, check, evidence, owner, pass condition.

## Rollout
Strategy, traffic or population, observation window, stop criteria.

## Rollback
Known-good artifact, ordered reversal, data-loss boundary, decision owner,
time to restore, last exercise date.

## Observability
Deploy marker, dashboards, alerts, person watching, escalation path.

## Cost and capacity
Expected delta, limit, budget owner.

## Open questions and accepted risks
Owner and review date for each.
```

## 6. Decision points

- **Promote or rebuild?** Promote the verified artifact. Rebuild only when the platform cannot promote, and then treat the rebuild as a new artifact requiring the same verification.
- **Pipeline or manual runbook?** Automate the repeatable path; keep a documented manual path for emergencies. Both need the same evidence.
- **Rolling, blue/green or canary?** Rolling is simple but mixes versions; blue/green gives fast switching but doubles capacity; canary limits exposure but needs comparable traffic and a reliable baseline.
- **Stop or continue?** Stop on a failed critical path, a version mismatch, a security signal or a cost limit. Do not average away a critical failure with healthy checks.
- **Fix forward or roll back?** Roll back when the release is the suspected cause and a known-good artifact exists. Fix forward when data or schema has moved and reverting would corrupt state. Name which and why.

## 7. Common mistakes

- Treating a successful pipeline as proof the product works.
- Rebuilding between environments and calling the result the same release.
- Verifying a preview URL and reporting it as production.
- Retaining only the current artifact, leaving no rollback target.
- Adding approval gates with no named decision or evidence.
- Measuring deploy frequency while ignoring change failure rate or recovery time.
- Letting a platform default choose the rollout strategy without checking state compatibility.
