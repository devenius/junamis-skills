# Module failure modes

Module failures usually surface in a consumer's plan, long after the module was written. The cause is often a hidden default, an unpinned source, a provider assumption or a contract change released as a patch.

## When to load this reference

Load when a module is broken, over-coupled, leaking a secret, failing after an upgrade, incompatible with a provider version, or leaving test resources behind.

## Failure table

| Failure | Symptom | Immediate action | Recovery |
|---|---|---|---|
| Thin wrapper | Module adds no abstraction; consumers pass every argument through | Stop and reconsider | Use the resource directly or redesign the concept |
| Hidden environment | Account, region, CIDR or name is a default | Make it an input with validation | Re-plan consumers; check target and exposure |
| Hidden shared dependency | Module creates its own network, cluster or database | Identify duplicate ownership | Accept the dependency as an input; remove the duplicate |
| Provider block in module | `count`, `for_each` or `depends_on` fails | Remove the block | Declare requirements and aliases; pass providers from the root |
| Alias not passed | Child uses the wrong region or account | Stop; check the plan target | Declare `configuration_aliases`; pass `providers` explicitly |
| Unpinned source | Branch ref or floating constraint | Pin a tag, SHA or exact version | Commit the lock file; re-plan |
| Constraint conflict | Init fails because modules require incompatible providers | Identify both constraints | Raise the minimum deliberately or split the dependency |
| Breaking patch | Address or default changes in a patch release | Revert or pin back | Release a major, add `moved` and migration notes |
| Secret output | Sensitive value crosses module boundaries | Mark or remove the output | Use a secret reference; rotate if exposed |
| Output sprawl | Consumers depend on internal attributes | Reduce the output surface | Add a stable interface and deprecate internals |
| Test leftovers | Apply test leaves resources or cost | Stop the run | Clean up in the test account; add unique names and cleanup checks |
| Mock blind spot | Test passes, real provider differs | Add an apply test for the critical path | Isolate the account; record what remains unverified |
| Deep tree | Ownership and dependencies are hard to trace | Map the call graph | Flatten, invert dependencies, reduce layers |
| Module upgrade breaks consumers | New required input, removed output or replacement | Stop the rollout | Add compatibility, `moved`, or a major release |

## Hidden-default triage

1. List every default in the module.
2. Mark any default that encodes an account, region, environment, CIDR, size, retention or identity.
3. Ask whether the value is safe in the least privileged environment.
4. Replace unsafe defaults with required inputs and validation.
5. Re-plan every consumer; a changed default can alter the target or exposure.

A default is not safe because it is convenient. It is safe when it is correct for any caller that does not override it.

## Provider triage

- Confirm the module declares `required_providers` with a source.
- Confirm aliases are declared by the module and passed by the caller.
- Confirm no `provider` block exists in a reusable module.
- Confirm the provider version in the lock file satisfies every module's constraint.
- Confirm the plan's target account and region match the intended provider configuration.
- If a module needs two configurations, declare both aliases and require the caller to pass both.

## Upgrade triage

1. Read the changelog and diff the module's public interface.
2. Compare inputs, outputs, defaults and resource addresses.
3. Check for `moved` or `removed` blocks and migration notes.
4. Run the previous consumer fixture against the new version.
5. Plan in a non-production root and review every address change.
6. Roll out by environment with a rollback pin.
7. If a patch release changed behavior, pin back and treat it as a release defect.

## Secret and state triage

- A variable marked sensitive is still stored in state unless it is ephemeral or write-only and the provider supports that path.
- An output marked sensitive is still stored in state; it is only redacted from CLI display.
- A test fixture must not contain real credentials or production data.
- If a secret was exposed, restrict access, rotate, confirm denial and clean copies. Do not print the value.

## Test triage

- A failing plan test usually means logic, type or validation, not provider behavior.
- A failing apply test can be quota, permission, naming, dependency order or provider behavior.
- A test that passes with mocks but fails in a real account needs an apply test or a fixture with real provider calls.
- Leftover resources mean the test account or cleanup is not isolated enough.
- A test that never fails may be asserting a constant or a mocked value rather than the contract.

## Reporting

State the module, version, source, consumer and provider constraint. Name what was inspected and what was not. Do not claim a test or plan ran unless the user ran it and the result was reviewed.

## Sources

- HashiCorp, Terraform modules, providers within modules and version constraints, v1.17.x: https://developer.hashicorp.com/terraform/language/modules/develop/providers and https://developer.hashicorp.com/terraform/language/expressions/version-constraints — accessed 2026-12-08.
- HashiCorp, Terraform variable and output sensitivity, v1.17.x: https://developer.hashicorp.com/terraform/language/manage-sensitive-data — accessed 2026-12-08.
- HashiCorp, Terraform tests and cleanup, v1.17.x: https://developer.hashicorp.com/terraform/cli/commands/test — accessed 2026-12-08.
- OpenTofu, modules and tests, v1.13.x: https://opentofu.org/docs/language/modules/ and https://opentofu.org/docs/cli/commands/test/ — accessed 2026-12-08.
