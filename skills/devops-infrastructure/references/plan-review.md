# Plan review

Read a provisioning plan as a change proposal, not as a formality. The goal is to explain every operation and its consequence before the user decides to apply.

## When to load this reference

Load when a Terraform/OpenTofu plan, Pulumi preview, CloudFormation change set, Bicep what-if or Ansible check run must be reviewed, or when you must define what evidence an approver needs.

## Freeze the review

Record before reading output:

| Field | Example |
|---|---|
| Tool and version | Terraform 1.17.x, OpenTofu 1.13.x, Pulumi CLI, CloudFormation, Bicep CLI |
| Provider versions | From the dependency lock file or provider output; do not guess |
| State backend and workspace/stack | Backend type, bucket/container, key/prefix, workspace or stack name |
| Target account and environment | Account ID or alias, subscription/project, region, production or non-production |
| Configuration revision | Commit SHA and the file list under review |
| Plan artifact | Speculative plan, saved plan file, change-set ARN/ID, what-if output |
| Authorization | Who approved read-only planning and who may approve apply |
| Command | Exact command and flags; note whether the plan refreshed state |

A plan reviewed against the wrong account or workspace is not evidence. If any of these fields is missing, say so and keep the review open.

## Read the operations

| Operation | Terraform-style marker | Meaning | First question |
|---|---|---|---|
| Create | `+` | New remote object | Does it belong to this environment, with owner, tags, encryption and network placement? |
| Update in place | `~` | Attribute change without replacement | Is the attribute security-, availability- or cost-relevant? |
| Destroy | `-` | Object deletion | Who owns it, what data is lost, and what is the recovery path? |
| Replace | `-/+` | Destroy then create, or create then destroy | Is the resource stateful, and can old and new coexist? |
| Read | Data source | Read during plan or apply | Does it introduce a dependency on another team's resource? |
| Unknown | "known after apply", "computed" | Value unavailable at plan time | What decision is being made without that value? |
| No-op | No operation listed | Refreshed state matches configuration | Was the correct state and provider version used? |

Rules:

- Read the legend the tool prints. Symbols and wording differ across tools and versions.
- A summary line such as "2 to add, 1 to change, 2 to destroy" is a count, not an explanation. Open each resource block.
- A plan that says "no changes" still depends on the state, account, workspace and provider version being correct.
- Do not treat "known after apply" as approval of the unknown value. Plan in stages, or state which decision remains pending.
- A saved Terraform plan contains the full configuration and planned values, including sensitive data. It is a sensitive artifact, not a shareable log.

## Replacement decision table

| Resource class | Default decision | Evidence required before apply |
|---|---|---|
| Stateless compute or container | Replacement may be acceptable | Capacity during overlap, traffic draining, health gate, old/new compatibility |
| Managed database or data warehouse | Stop | Snapshot/restore test, replication or migration, connection cutover, rollback or forward-fix |
| Block storage, file system or object bucket | Stop | Snapshot, backup, retention, data copy, mount or endpoint cutover |
| Queue, topic or stream | Stop and model | In-flight messages, consumer offsets, retention, dual-publish or drain |
| DNS, certificate or load balancer | Sequence carefully | TTL, propagation, certificate coverage, health checks, rollback record |
| IAM role or policy | Treat as security change | Expanded actions/resources/principals, trust conditions, dependent workloads |
| Network route, firewall or peering | Treat as exposure change | Before/after reachability, default deny, rollback route, maintenance window |
| Stateful singleton with no standby | Explicit downtime decision | Owner acceptance, maintenance window, restore path, communication |

A replacement is not "safe" because the provider calls it routine. The data and availability answer decides.

## Destroy review checklist

- Name every destroyed resource and its owner.
- State whether it holds data, and whether a backup or snapshot exists and was restored in a test.
- Check for dependencies that will also be destroyed or orphaned.
- Check retention, legal hold, audit and cost implications.
- Confirm the resource is not shared with another environment or team.
- Prefer `removed`/forget-without-destroy or an import/move when the intent is to stop managing rather than delete.
- Require explicit approval for production, data-bearing or shared destruction.

## Trace the effective configuration

The diff is the last mile. Before accepting it:

1. Read root variables, `.tfvars` or stack configuration, locals and environment-specific overrides.
2. Follow module sources and versions; check whether the module changes behavior through defaults or conditionals.
3. Inspect data sources that supply account IDs, subnet IDs, images, secrets or DNS names.
4. Check `count`/`for_each` keys; a key change can look like a replacement.
5. Check lifecycle rules: `create_before_destroy`, `prevent_destroy`, `ignore_changes`, `replace_triggered_by`.
6. Verify provider configuration: region, account assumption, default tags and aliases.
7. Search for hard-coded account IDs, credentials, public CIDRs and resources named for another environment.

## Tool-specific notes

| Tool | What the artifact proves | What it does not prove |
|---|---|---|
| Terraform/OpenTofu plan | Proposed operations from refreshed state and configuration | That the plan is current after any later change, or that apply will succeed |
| Saved Terraform plan | The exact reviewed operations, if applied unmodified | That the plan file is safe to share; it can contain secrets |
| Pulumi preview | Proposed resource operations and optional diffs/JSON | That provider-side constraints, quotas or runtime conditions will pass |
| CloudFormation change set | Add/modify/delete and before/after properties | That the stack update will succeed; runtime failures remain possible |
| Bicep what-if | Predicted changes at a deployment scope | That every "ignore"/"nochange" is intended or that deployment will succeed |
| Ansible `--check` | Changes reported by modules that support check mode | Behavior of modules that do not support it, or tasks depending on registered results |

Verify the installed version's documented flags and semantics. Do not transplant a command from another tool or release.

## Approval evidence

The review is ready to hand off when it contains:

- the frozen fields above;
- the full list of resources by operation, not only counts;
- an explanation and data-impact statement for every replace and destroy;
- the identity, network, encryption, backup and policy findings;
- the drift decision for existing resources;
- the apply command, approver, maintenance window and observation window;
- rollback or forward-fix, including what cannot be undone;
- every unverified item and the reason.

## Common mistakes

- Reviewing a speculative plan as if it were the saved plan that will be applied.
- Approving a replacement because the resource is "managed by code" and therefore assumed reproducible.
- Ignoring a destroy that appears only because a resource was removed from configuration.
- Treating a provider-normalized attribute as drift and "fixing" it destructively.
- Reading the summary count and skipping the resource blocks.
- Sharing a saved plan or raw state in a ticket, chat or model prompt.
- Presenting a plan as applied.

## Sources

- HashiCorp, Terraform `plan` command and plan-output documentation, v1.17.x (latest at access): https://developer.hashicorp.com/terraform/cli/commands/plan — accessed 2026-12-08.
- HashiCorp, Terraform lifecycle meta-argument, v1.17.x: https://developer.hashicorp.com/terraform/language/meta-arguments/lifecycle — accessed 2026-12-08.
- OpenTofu, `tofu plan`, v1.13.x (latest at access): https://opentofu.org/docs/cli/commands/plan/ — accessed 2026-12-08.
- Pulumi, `pulumi preview` command reference: https://www.pulumi.com/docs/iac/cli/commands/pulumi_preview/ — accessed 2026-12-08.
- AWS, CloudFormation change sets: https://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/using-cfn-updating-stacks-changesets.html — accessed 2026-12-08.
- Microsoft, Bicep what-if: https://learn.microsoft.com/azure/azure-resource-manager/bicep/deploy-what-if — accessed 2026-12-08.
- Ansible, check mode and diff mode: https://docs.ansible.com/ansible/latest/playbook_guide/playbooks_checkmode.html — accessed 2026-12-08.
