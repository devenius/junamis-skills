# Apply and approval

Approval is a decision to accept a specific, reviewed change against a specific target. It is not a reaction to a green pipeline.

## When to load this reference

Load when defining approvers, apply identity, protected environments, CI plan/apply separation, saved-plan handling, observation, emergency changes or policy gates.

## Roles

| Role | Responsibility | Must not |
|---|---|---|
| Change author | Produces configuration, intent and verification plan | Approve their own production change alone |
| Reviewer | Checks plan, risk, policy and recovery | Apply under a different identity to bypass review |
| Approver | Accepts residual risk for the account and environment | Approve without the plan and evidence |
| Plan identity | Reads state and providers, produces the plan | Write state or cloud resources |
| Apply identity | Executes the approved plan | Broaden scope or run unreviewed commands |
| Observer | Watches agreed signals during the window | Declare success without evidence |

Separate plan and apply identities where the platform allows it. The apply role should be narrower than the plan role: it needs to create, update and delete only the resources in scope, not administer the whole account.

## Approval record

Record:

1. Change identifier, commit and configuration directory.
2. Tool and provider versions and backend/workspace.
3. Account, region, environment and target evidence.
4. Plan artifact identity and when it was produced.
5. Resource delta, with every replace and destroy explained.
6. Policy results and any exception with owner and expiry.
7. Identity, network, encryption and backup evidence.
8. Approver name or role, channel and time.
9. Apply owner, window, stop condition and observation period.
10. Rollback or forward-fix and what cannot be rolled back.

Approval covers that plan, not "the next apply" or "anything needed to fix it".

## Saved-plan handling

- A saved plan contains the full configuration and planned values, including sensitive data in cleartext. Store it as a sensitive artifact with short retention.
- `apply PLAN_FILE` does not prompt; passing the file is the approval. Do not add `-auto-approve` to a saved plan.
- A saved plan does not re-plan. If configuration, variables, provider lock or remote objects changed, it is stale.
- Apply with the same tool version, provider lock and backend as the plan. A different backend or provider can invalidate it.
- Delete plan artifacts after the observation window unless the retention policy requires otherwise.
- Never attach a saved plan to a ticket, chat or pull request visible to untrusted forks.

## CI plan/apply split

| Stage | Trigger | Credentials | Artifact | Gate |
|---|---|---|---|---|
| Format and validate | Every push | None or read-only | Log | Must pass |
| Speculative plan | Pull request | Read-only plan role | Plan summary and JSON | Reviewer and policy |
| Release plan | Protected branch or tag | Read-only plan role | Saved plan and JSON | Freshness, policy, approval |
| Apply | Approved environment | Restricted apply role via OIDC | Apply log | Required reviewers and concurrency lock |
| Verify | After apply | Read-only | Health and drift evidence | Observation window |

Rules:

- One concurrency group per state. A lock timeout is not a substitute for serialization.
- Pin the tool version, provider lock and policy-engine version in the pipeline.
- Do not let a pull request from a fork read production state or secrets.
- Do not promote a plan across environments. Plan each target separately.
- Do not reuse a plan after rebasing, variable changes, provider upgrades or state changes.
- Keep an auditable link from commit to plan to approval to apply.

## Policy gates

- Evaluate the effective plan, typically `show -json`, not only source files.
- Version policy rules and test them with fixtures that must pass and fixtures that must fail.
- Cover destructive actions, public exposure, identity scope, encryption, tagging, backup, retention and required approvals.
- Make the gate fail closed. A missing plan, parse error or unknown rule should block, not pass.
- Exceptions name the rule, resource, reason, owner and expiry. Blanket or permanent exceptions are findings.
- A policy pass is not an approval and does not replace review of data and availability risk.

## Emergency changes

An emergency does not remove the need for evidence. A safe emergency path:

1. Name the incident, the minimum change and the rollback or forward-fix.
2. Use the smallest scope; avoid a broad apply or unrelated refactoring.
3. Produce a plan, even if the review window is short.
4. Use break-glass identity with time-boxed access and alerting.
5. Record the approver, time, plan and outcome.
6. Review the change and the access after the incident.

Never accept "the release is tonight" as a reason to skip a stateful replacement or public exposure review.

## Observation and closure

- Name the signals: error rate, latency, saturation, failed health checks, drift and policy state.
- Name the duration and who watches.
- Name the stop condition and who may stop or roll forward.
- Close only when the agreed checks pass and the plan artifacts are handled per retention.
- If the apply fails partway, stop and re-plan; do not retry blindly.

## Sources

- HashiCorp, Terraform apply saved-plan mode, `-auto-approve`, partial apply and no automatic rollback, v1.17.x: https://developer.hashicorp.com/terraform/cli/commands/apply — accessed 2026-12-08.
- HashiCorp, Terraform plan saved-plan sensitivity, v1.17.x: https://developer.hashicorp.com/terraform/cli/commands/plan — accessed 2026-12-08.
- OpenTofu, apply and plan commands, v1.13.x: https://opentofu.org/docs/cli/commands/apply/ and https://opentofu.org/docs/cli/commands/plan/ — accessed 2026-12-08.
- Open Policy Agent, policy language and Terraform: https://www.openpolicyagent.org/docs/latest/policy-language/ and https://www.openpolicyagent.org/docs/latest/terraform/ — accessed 2026-12-08.
- NIST, SP 800-218, Secure Software Development Framework, 2022-02-03: https://csrc.nist.gov/pubs/sp/800/218/final — accessed 2026-12-08.
