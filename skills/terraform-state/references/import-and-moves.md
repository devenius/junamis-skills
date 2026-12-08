# Import and moves

Import and state moves change the binding between configuration and real objects. They do not create, fix or delete the object. Review them as state changes with a backup, a named operator and a post-change plan.

## When to load this reference

Load when adopting existing resources, renaming or moving addresses, refactoring resources into modules, handing objects off unmanaged, removing stale bindings, or deciding whether state surgery is justified.

## Least-invasive ladder

Apply the first mechanism that satisfies the intent. State surgery is last, not first.

| Step | Mechanism | Mutates state? | Reviewable before effect? |
|---|---|---|---|
| 1 | Correct configuration and let the normal plan explain the difference | No, until apply | Yes, in a plan |
| 2 | `moved` block for an address change | Yes, during plan/apply | Yes, in a plan |
| 3 | `removed` block with `destroy = false` to stop managing | Yes, during plan/apply | Yes, in a plan |
| 4 | `import` block with a generated or written resource | Yes, during plan/apply | Yes, in a plan |
| 5 | `import ADDRESS ID` command | Immediately | No; only after a backup and review |
| 6 | `state mv` | Immediately | No; only with approval, backup and a window |
| 7 | `state rm` | Immediately; object remains | No; only with approval, backup and a window |

If the task is "make the plan stop showing this resource", step 1 or 2 is usually the answer. Destroy and recreate is a data decision, not a state cleanup.

## Import blocks

An `import` block binds an existing object to a resource address and is planned before it takes effect. The configuration must already describe the object, or be generated for review.

```hcl
import {
  to = aws_instance.api
  id = "i-0123456789abcdef0"
}

resource "aws_instance" "api" {
  # Reviewed configuration for the existing object.
}
```

Rules:

- `to` must be a valid resource address, including module, `count` or `for_each` instance keys where applicable.
- `id` is provider-specific. Read the provider documentation; do not guess the format.
- `terraform plan -generate-config-out=PATH` can draft configuration for imported resources that are not already declared. The option is documented as experimental, the output must be reviewed, and the target file must not already exist.
- Import does not prove the configuration matches. Plan after import and review every proposed change; a mismatch can appear as an update or replacement.
- One remote object must map to one address. Importing the same object twice can produce unwanted behavior.
- Prefer the import block over the CLI command when the change must pass review and policy gates.
- Some providers or resources do not support import. Stop and record the gap rather than inventing an ID or a workaround.

## CLI import

`terraform import ADDRESS ID` writes state immediately. Use it only when:

1. The target address and object ID are confirmed.
2. State has a verified backup or restorable version.
3. The operator and window are named.
4. A post-import plan is part of the procedure.
5. The provider configuration used for import is the intended account and region.

The command does not create configuration. A missing or wrong resource block leaves an imported object that the next plan may propose to change or destroy.

## moved blocks

`moved` records an address change so Terraform reinterprets the existing object at the new address instead of planning a destroy and create.

```hcl
moved {
  from = aws_instance.worker
  to   = aws_instance.helper
}
```

- `from` and `to` accept resources, module instances and resources inside modules.
- The block belongs in the configuration that contains the new address.
- After a move, plan immediately and confirm there is no destroy at the old address.
- Keep `moved` blocks long enough for every environment and workspace to apply the new configuration. Removing them too early can make an old state look like a deletion.
- A move across resource types is not a rename; it needs a different migration design.

## removed blocks

A `removed` block stops managing an object. By default it removes the object from state and destroys it; `lifecycle { destroy = false }` removes it from state without destroying the real object.

```hcl
removed {
  from = module.legacy

  lifecycle {
    destroy = false
  }
}
```

- Terraform documentation states that `removed` requires v1.7 or later. Verify support in the installed version and in OpenTofu before relying on it.
- `destroy = false` is a handoff, not a deletion. Record who now owns the object.
- `destroy = true` is a destructive change and belongs in a reviewed plan with data and recovery evidence.
- Do not use `removed` to hide a resource that should still be managed.

## state mv

`state mv SOURCE DESTINATION` changes bindings in state so existing objects bind to new addresses.

- Source and destination must be the same kind of object: resource instance to resource instance, module instance to module instance.
- Moving a resource or instance requires the same resource type at the destination.
- `-dry-run` reports matching instances without changing state. Use it first.
- The command has no plan preview. Communicate a coordination window so nobody plans against the old configuration in the gap.
- State locking applies when the backend supports it. Do not disable it to force a move.
- After the move, re-plan and confirm the intended object is at the new address and no destroy is proposed.

Typical addresses:

```text
aws_instance.worker
module.app.aws_instance.worker
aws_instance.worker[0]
aws_instance.worker["blue"]
```

Quote addresses containing brackets in the shell.

## state rm

`state rm ADDRESS` removes the binding and leaves the real object in place. It does not delete infrastructure.

- Use it for a stale binding after the object was deleted, or for a deliberate handoff where `removed` is unavailable.
- Confirm no other state manages the same object; otherwise the object becomes double-managed or orphaned.
- A later configuration block at the same address can import or create a different object; be explicit about which outcome is intended.
- Never remove a binding merely because the plan is noisy. Classify the drift first.

## Verification after any binding change

1. The address exists exactly once in `state list`.
2. A plan shows no unintended destroy or replace at the old or new address.
3. The object's real identity, account and region match the configuration.
4. The state backup is retained until the observation window closes.
5. The owner of a handed-off object is recorded.
6. The change is noted in the change record with the operator and time.

## Sources

- HashiCorp, Terraform import command, import blocks, `moved`, `removed`, `state mv` and state overview, v1.17.x: https://developer.hashicorp.com/terraform/cli/commands/import, https://developer.hashicorp.com/terraform/language/block/moved, https://developer.hashicorp.com/terraform/language/block/removed and https://developer.hashicorp.com/terraform/cli/commands/state/mv — accessed 2026-12-08.
- HashiCorp, Terraform module removal and `removed` version requirement, v1.17.x: https://developer.hashicorp.com/terraform/language/modules/configuration — accessed 2026-12-08.
- HashiCorp, Terraform plan `-generate-config-out`, v1.17.x: https://developer.hashicorp.com/terraform/cli/commands/plan — accessed 2026-12-08.
- OpenTofu, import and state documentation, v1.13.x: https://opentofu.org/docs/language/import/ and https://opentofu.org/docs/language/state/ — accessed 2026-12-08.
