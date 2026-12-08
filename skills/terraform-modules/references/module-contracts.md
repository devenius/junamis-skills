# Module contracts

A module contract is its public interface: inputs, outputs, provider requirements and the behavior a consumer may rely on. Review the contract before the implementation.

## When to load this reference

Load when designing or reviewing variables, outputs, validations, provider requirements, aliases or the assumptions a module makes about its environment.

## Input variables

| Property | Practice | Review question |
|---|---|---|
| Name | Consumer-facing noun; consistent across modules | Would a caller understand it without reading the implementation? |
| Type | Explicit `string`, `number`, `bool`, `list`, `map`, `set`, `object` or `tuple` | Is `any` justified? Does the type reject malformed values early? |
| Description | What it controls, unit, format and valid range | Can a caller use it without guessing? |
| Default | Safe, neutral and documented; no account, region, CIDR or secret | Does the default hide an environment? |
| Validation | `validation` block with a specific `error_message` | Does it reject impossible or unsafe values? |
| Nullable | Set deliberately; decide whether `null` means unset or invalid | Can a null silently disable a control? |
| Sensitive | `sensitive = true` for secret-bearing values | Does the value still reach state? |
| Ephemeral | `ephemeral = true` only where supported and appropriate | Does the value need to persist? |
| Const | `const = true` when used in module `source` or `version` | Is the expression known at init time? |

```hcl
variable "environment" {
  description = "Deployment environment: dev, staging or prod."
  type        = string

  validation {
    condition     = contains(["dev", "staging", "prod"], var.environment)
    error_message = "environment must be dev, staging or prod."
  }
}

variable "database_password" {
  description = "Password for the application database role."
  type        = string
  sensitive   = true
}
```

Rules:

- Every input gets a type. Untyped inputs accept almost anything and fail late.
- Defaults must be safe for the least privileged environment. A public CIDR, admin role or production account is never a safe default.
- Validation is for the contract, not for provider-side checks that need remote data.
- `sensitive` redacts CLI display; it does not encrypt state. Use a secret reference and a write-only or ephemeral path where available.
- A variable used in a module `source` or `version` must be `const = true`; Terraform needs the value during init. Verify the feature in the installed release.

## Outputs

| Property | Practice | Review question |
|---|---|---|
| Name | Stable, consumer-facing and documented | Is this an internal detail? |
| Value | Minimal attribute set needed by consumers | Does it expose the whole resource object? |
| Description | What the value is and how to use it | Is the format clear? |
| Sensitive | Mark secret-bearing outputs | Is the value safe to cross a module boundary? |
| Ephemeral | Child module outputs only, where supported | Does the value need to persist? |
| Depends_on | Use when the output must wait for a dependency | Is the ordering intentional? |
| Precondition | Assert a cross-resource assumption | Does the plan fail clearly when the assumption is false? |

Rules:

- Outputs are an API. Renaming or removing one is a breaking change even if the resource still exists.
- Prefer a small set of stable IDs, names and endpoints over raw resource objects.
- Do not output passwords, tokens or private keys unless the consumer genuinely needs them and the state exposure is accepted.
- An output that references a sensitive value is sensitive; do not assume the marking propagates through every expression in every version.
- Root module outputs are user-facing; child module outputs are composition glue. Keep both intentional.

## Provider requirements

Every module declares its own requirements, even though provider configurations are shared.

```hcl
terraform {
  required_providers {
    aws = {
      source                = "hashicorp/aws"
      version               = ">= 5.0"
      configuration_aliases = [aws.replica]
    }
  }
}
```

| Rule | Why |
|---|---|
| Explicit `source` for every provider | The local name is not a global identifier; ambiguous sources break installs. |
| Minimum constraint in reusable modules | Consumers can choose a newer compatible version. |
| Bounded constraint in root modules | Prevents an accidental major upgrade. |
| `configuration_aliases` for non-default configurations | The caller must be able to pass the alias explicitly. |
| No `provider` block in a reusable module | A module with its own provider configuration cannot use `count`, `for_each` or `depends_on`. |
| Pass aliases through the caller's `providers` argument | Aliases are never inherited automatically. |

Only default provider configurations are inherited by child modules. Additional aliases must be passed. If a module needs two regions or two accounts, declare the aliases and require the caller to supply both.

## Assumptions and guarantees

Document what the module expects and what it promises:

- **Assumption:** the VPC exists, the subnet has a route, the cluster version is supported, the caller supplies a private CIDR, the account has quota.
- **Guarantee:** the module returns a private endpoint, tags every resource, enables encryption, creates a stable name, or refuses an invalid environment.

Express important assumptions as `precondition` or variable validation where the value is available at plan time. Express guarantees as outputs and tests. Do not hide an assumption in a default that silently changes the architecture.

## Contract review checklist

- Every input and output has a type and a description.
- Defaults are safe, neutral and free of account, region, CIDR and secret values.
- Validation messages name the accepted values and the reason.
- Sensitive and ephemeral handling is deliberate and documented.
- Provider sources, constraints and aliases are declared per module.
- No reusable module contains a `provider` block.
- Outputs expose the minimum stable surface.
- Assumptions and guarantees are written down and tested.
- The module name describes an architectural concept, not a single resource type.

## Sources

- HashiCorp, Terraform input variables, outputs, variable validation and sensitive data, v1.17.x: https://developer.hashicorp.com/terraform/language/values/variables and https://developer.hashicorp.com/terraform/language/manage-sensitive-data — accessed 2026-12-08.
- HashiCorp, Terraform provider requirements, v1.17.x: https://developer.hashicorp.com/terraform/language/providers/requirements — accessed 2026-12-08.
- HashiCorp, Terraform providers within modules, v1.17.x: https://developer.hashicorp.com/terraform/language/modules/develop/providers — accessed 2026-12-08.
- HashiCorp, Terraform module composition and preconditions, v1.17.x: https://developer.hashicorp.com/terraform/language/modules/develop/composition — accessed 2026-12-08.
