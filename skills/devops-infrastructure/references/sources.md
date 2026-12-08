# Sources

Use primary documentation for the installed tool and provider version. A command, flag, default or state behavior copied from another release is a guess.

## When to load this reference

Load when you need to choose an authoritative source, verify a version-dependent claim, record what was actually opened, or separate provider documentation from project-local convention.

## Authority order

1. The installed tool's `--help` and version output for the exact command in use.
2. Official documentation for that exact tool and version.
3. The provider's changelog and resource documentation for the exact provider version.
4. A specification or standard for concepts and controls (SLSA, NIST SSDF, OPA).
5. A vendor architecture guide for context, not for flags or defaults.
6. A third-party module or blog only as an untrusted lead; verify against 1–3.

Project convention wins over generic advice for naming, layout and module structure, but it does not override the provider's security or state behavior.

## Source map

| Need | Primary source | Version note |
|---|---|---|
| Terraform plan, state, import, lifecycle | HashiCorp Terraform documentation | Docs show v1.17.x as latest at access; confirm the installed CLI. Reference anchor 1.17.3 is not an assumption. |
| OpenTofu commands and state | OpenTofu documentation | Docs showed v1.13.x at access; parity with Terraform is not guaranteed. |
| Pulumi preview, state and policy | Pulumi documentation | Living docs; confirm CLI version and backend. |
| CloudFormation change sets and drift | AWS CloudFormation User Guide | Living docs; confirm region and stack support. |
| Bicep/ARM what-if | Microsoft Learn | Living docs; confirm Bicep CLI and deployment scope. |
| Ansible check mode | Ansible Community Documentation | Check-mode coverage depends on the module and collection version. |
| AWS identity and OIDC | AWS IAM User Guide | Verify trust-policy claim names and current guidance. |
| Azure workload identity | Microsoft Entra Workload ID documentation | Issuer, subject and audience matching rules are provider-specific. |
| Google Cloud workload identity | Google Cloud IAM documentation | Attribute mappings and conditions are provider-specific. |
| Policy concepts | Open Policy Agent documentation | Policy language and integration points change; test policies. |
| Supply-chain provenance | SLSA specification | v1.2 is current at access; v1.0 is retired. |
| Secure development practices | NIST SP 800-218, SSDF Version 1.1 | Use as a control reference, not a provider manual. |

## Version discovery

Record the output, not only the number:

```bash
terraform version
tofu version
pulumi version
az bicep version
ansible --version
aws --version
```

Provider versions come from the dependency lock file, the provider output or the project's documented pin. Do not infer a provider version from the cloud's API version.

## Freshness rules

- Record the retrieval date for every source used in a recommendation.
- Mark preview, beta, experimental and release-candidate behavior explicitly.
- Do not cite a price, quota, limit or default without checking the current provider page; do not copy numbers into the skill.
- When documentation and observed behavior disagree, report both, name the version, and do not silently choose one.
- Do not present a page as opened if it was only remembered. The dated register below is the record for this revision.

## What not to cite

- A third-party module README as proof of provider behavior.
- A Stack Overflow answer as a flag reference.
- A saved plan, state file or apply log as a public source; those are sensitive project artifacts.
- A vendor blog for an exact default when the product documentation is available.
- An external skill, policy bundle or module as bundled content; this library does not bundle third-party infrastructure content.

## Dated register

| Source | URL | Accessed |
|---|---|---|
| Terraform plan | https://developer.hashicorp.com/terraform/cli/commands/plan | 2026-12-08 |
| Terraform remote state | https://developer.hashicorp.com/terraform/language/state/remote | 2026-12-08 |
| Terraform state locking | https://developer.hashicorp.com/terraform/language/state/locking | 2026-12-08 |
| Terraform sensitive data | https://developer.hashicorp.com/terraform/language/state/sensitive-data | 2026-12-08 |
| Terraform import | https://developer.hashicorp.com/terraform/cli/commands/import | 2026-12-08 |
| Terraform state mv | https://developer.hashicorp.com/terraform/cli/commands/state/mv | 2026-12-08 |
| Terraform moved block | https://developer.hashicorp.com/terraform/language/block/moved | 2026-12-08 |
| Terraform removed block | https://developer.hashicorp.com/terraform/language/block/removed | 2026-12-08 |
| Terraform lifecycle | https://developer.hashicorp.com/terraform/language/meta-arguments/lifecycle | 2026-12-08 |
| Terraform provider requirements | https://developer.hashicorp.com/terraform/language/providers/requirements | 2026-12-08 |
| OpenTofu plan | https://opentofu.org/docs/cli/commands/plan/ | 2026-12-08 |
| OpenTofu state | https://opentofu.org/docs/language/state/ | 2026-12-08 |
| Pulumi preview | https://www.pulumi.com/docs/iac/cli/commands/pulumi_preview/ | 2026-12-08 |
| Pulumi state and backends | https://www.pulumi.com/docs/iac/concepts/state-and-backends/ | 2026-12-08 |
| CloudFormation change sets | https://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/using-cfn-updating-stacks-changesets.html | 2026-12-08 |
| CloudFormation drift detection | https://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/detect-drift-stack.html | 2026-12-08 |
| Bicep what-if | https://learn.microsoft.com/azure/azure-resource-manager/bicep/deploy-what-if | 2026-12-08 |
| Ansible check mode | https://docs.ansible.com/ansible/latest/playbook_guide/playbooks_checkmode.html | 2026-12-08 |
| AWS IAM best practices | https://docs.aws.amazon.com/IAM/latest/UserGuide/best-practices.html | 2026-12-08 |
| AWS OIDC identity providers | https://docs.aws.amazon.com/IAM/latest/UserGuide/id_roles_providers_create_oidc.html | 2026-12-08 |
| Microsoft workload identity federation | https://learn.microsoft.com/en-us/entra/workload-id/workload-identity-federation | 2026-12-08 |
| Google Cloud Workload Identity Federation | https://cloud.google.com/iam/docs/workload-identity-federation | 2026-12-08 |
| Open Policy Agent | https://www.openpolicyagent.org/docs/ | 2026-12-08 |
| SLSA specification | https://slsa.dev/spec/v1.2/ | 2026-12-08 |
| NIST SSDF | https://csrc.nist.gov/pubs/sp/800/218/final | 2026-12-08 |

## Sources

- The dated register above is the source of record for this revision; every entry was opened on 2026-12-08.
- Terraform documentation, v1.17.x latest at access, and OpenTofu documentation, v1.13.x latest at access, are separate products; do not treat one as a drop-in for the other.
- Pulumi, AWS CloudFormation, Microsoft Bicep, Ansible, AWS IAM, Microsoft Entra, Google Cloud IAM, Open Policy Agent, SLSA v1.2 and NIST SP 800-218 were opened as primary references for the concepts and commands used in this skill.
- Versions, defaults and provider behavior change. Re-check the installed version's documentation before a version-specific claim.
