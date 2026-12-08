# Testing and registry

Tests prove the contract. A registry release makes that contract available to consumers. Neither is a substitute for reviewing the module's source and license.

## When to load this reference

Load when writing module tests, choosing plan versus apply coverage, designing fixtures, preparing examples or a registry release, or reviewing provenance and trust for a module source.

## Test layers

| Layer | Command | Proves | Does not prove |
|---|---|---|---|
| Format | `terraform fmt -check -recursive` | Canonical formatting | Behavior |
| Validate | `terraform validate` | Syntax, types, references, provider schema | Runtime behavior |
| Plan test | `terraform test` with `command = plan` | Logic, defaults, validation, outputs, conditions | Real provider behavior |
| Apply test | `terraform test` with `command = apply` | Real resource creation and interaction | Production fitness |
| Consumer fixture | Plan in a representative root | The module composes with real inputs | Every consumer |
| Upgrade test | Previous major state plus new module | The migration plans without unintended replacement | All provider edge cases |

## Test file basics

Terraform tests use `.tftest.hcl` or `.tftest.json`. A file contains optional `test`, `variables` and `provider` blocks and one or more `run` blocks.

```hcl
variables {
  environment = "test"
}

run "valid_environment" {
  command = plan

  assert {
    condition     = module.example.environment == "test"
    error_message = "environment output did not match the input"
  }
}

run "rejects_invalid_environment" {
  command = plan

  variables {
    environment = "production-ish"
  }

  expect_failures = [
    var.environment,
  ]
}
```

Rules:

- `run` blocks default to `command = apply`; set `command = plan` for unit-style checks.
- `assert` conditions reference configuration values, outputs and earlier run outputs.
- `expect_failures` names the checkable object whose custom condition should fail. It tests custom validation and preconditions, not type errors.
- Root `variables` apply to every run; a run-level `variables` block overrides them.
- Tests keep state in memory and separate from the real configuration state, but apply-mode tests still create real infrastructure.
- Use `-filter` to select files, `-test-directory` to change the test directory and `-junit-xml` for a machine-readable report where supported. Confirm the installed CLI.
- Terraform documents the test framework from v1.6.0 and provider mocking from v1.7.0. Verify OpenTofu's test feature set separately.

## Plan versus apply coverage

| Question | Plan test | Apply test |
|---|---|---|
| Does a default compute the expected name? | Yes | Yes |
| Does validation reject an invalid value? | Yes | Yes |
| Does the provider create the resource with the expected attributes? | No | Yes |
| Does a dependency order correctly at runtime? | Partial | Yes |
| Does an immutable attribute force replacement? | Sometimes | Yes |
| Does cleanup leave resources behind? | No | Yes |

Default to plan tests for speed and safety. Add apply tests only for behavior that cannot be proven without the provider, and run them in an isolated account with quotas, unique names and cleanup checks.

## Mocks and fixtures

- Provider mocks can isolate data sources and computed values. Use them for logic, not for the provider behavior you are trying to verify.
- A fixture should represent a real consumer: same provider constraints, account shape and naming rules, with synthetic values.
- Do not use production credentials, state or data in tests.
- Do not assert on generated passwords, tokens or other values that may be sensitive or unstable.
- Record what the mock replaces and what remains unverified.

## Cleanup

Apply tests create real resources. Terraform attempts to destroy them at the end of each test file and reports anything it could not destroy.

- Use a dedicated test account or subscription with a low quota and a known cleanup path.
- Use unique, prefixed names to avoid collisions and make orphans findable.
- Check the test output for cleanup diagnostics, not just the pass/fail line.
- Purge leftovers before the next run; an orphan can distort the next plan.
- Do not run apply tests against production or a shared platform account.

## Registry release checklist

| Item | Why |
|---|---|
| Module address `namespace/name/provider` | Consumers use it in `source`; the provider segment must match the target. |
| Semantic version tag | The registry `version` constraint selects it. |
| README with inputs, outputs, providers and examples | Consumers need the contract without reading every file. |
| At least one runnable example | Proves the documented usage. |
| License | Consumers and organizations must know the terms. |
| Changelog and migration notes | Breaking changes need a path. |
| Tests and their scope | Shows what was proven and what was not. |
| Provider requirements and minimum tool version | Prevents unsupported installs. |
| Source repository and issue tracker | Provenance and support. |
| No secrets, state or generated credentials | Release artifacts are public or broadly readable. |

Publishing rules:

- Publish from a reviewed commit and a clean tree.
- Tag the exact version; do not move or reuse a tag.
- Verify the registry rendered the expected inputs, outputs, providers and examples.
- Keep a private registry's namespace and access policy under the same review as code.
- Treat a registry module as an external dependency: pin it in consumers, commit the lock file and review its changelog before upgrading.
- Do not bundle a third-party module or provider into this repository without a license and provenance review.

## Test evidence

Record:

1. Module, version and commit.
2. Tool and provider versions.
3. Test files and run blocks executed.
4. Plan versus apply scope and the account used.
5. Pass, fail, skip and cleanup results.
6. What was mocked or not covered.
7. The consumer fixture and its plan result.

A green test run with no record of scope is weak evidence. A plan test does not prove the provider creates the object; an apply test does not prove production fitness.

## Sources

- HashiCorp, Terraform tests, mocks and `terraform test`, v1.17.x: https://developer.hashicorp.com/terraform/language/tests and https://developer.hashicorp.com/terraform/cli/commands/test — accessed 2026-12-08.
- HashiCorp, Terraform validate and module structure, v1.17.x: https://developer.hashicorp.com/terraform/language/validate and https://developer.hashicorp.com/terraform/language/modules/develop — accessed 2026-12-08.
- HashiCorp, Terraform module publishing and sources, v1.17.x: https://developer.hashicorp.com/terraform/language/modules/develop/publish and https://developer.hashicorp.com/terraform/language/modules/sources — accessed 2026-12-08.
- OpenTofu, test command and modules, v1.13.x: https://opentofu.org/docs/cli/commands/test/ and https://opentofu.org/docs/language/modules/ — accessed 2026-12-08.
- SLSA specification: https://slsa.dev/spec/v1.2/ — accessed 2026-12-08.
