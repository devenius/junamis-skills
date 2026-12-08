# IAM and least privilege

Load when writing, reviewing or debugging an OCI policy, group or dynamic group.

## Policy skeleton

```
Allow <subject> to <verb> <resource-type> in <scope> [where <condition>]
```

Subjects: `group <name>`, `dynamic-group <name>`, or a user. Scope: `tenancy` or `compartment <path>`.

## Verbs

| Verb | Means | Typical principal |
|---|---|---|
| `inspect` | List resources, no confidential content | Auditor |
| `read` | Inspect plus metadata and resource content | Internal auditor |
| `use` | Read plus work with existing resources (update varies) | Operator |
| `manage` | Full control, including create and delete | Administrator |

## Resource-types

Individual types are narrow (`instances`, `volumes`, `buckets`, `policies`). Family types are broad (`instance-family`, `volume-family`, `virtual-network-family`, `object-family`). Prefer the narrowest type that covers the required operations.

## Least-privilege method

1. Name the exact operations (for example, launch an instance and attach it to a subnet).
2. Translate to resource-types; note operations that need several types (launch needs instance-family plus network use).
3. Scope to the narrowest compartment.
4. Decide whether the principal is human, workload or break-glass.
5. Write the statement, then attempt the action and a denied action.
6. Save the previous policy text for rollback.

```bash
oci iam policy get --policy-id <id> > policy-before.json
oci iam policy list --compartment-id <c>
```

## Dynamic groups

A dynamic group matches workloads by rule (for example, instances in a compartment). Workloads then use instance principals or resource principals instead of stored keys.

```
Allow dynamic-group app-instances to read buckets in compartment app-data
```

Rules are easy to over-match; review them as carefully as a policy.

## Common anti-patterns

- `manage all-resources in tenancy` for humans or workloads.
- Granting a group in one identity domain while assuming another domain is isolated for resources.
- Using conditions you cannot verify.
- Editing a policy attached low in the tree when the real grant is inherited.
- Leaving break-glass accounts unmonitored.

## Review checklist

- [ ] Subject is the intended principal and the right domain.
- [ ] Verb is the minimum.
- [ ] Resource-type is the narrowest.
- [ ] Compartment is the narrowest and the path is correct.
- [ ] Conditions are testable.
- [ ] Previous policy is saved.
- [ ] A denied path was tested.
