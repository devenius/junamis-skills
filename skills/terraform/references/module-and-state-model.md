# Module and state model

A Terraform configuration is a graph of modules, and state is the mapping between that graph and real objects. Most "Terraform is confusing" problems are really a boundary problem: the wrong thing is in the wrong module or the wrong state.

## When to load this reference

Load when deciding root-module and child-module boundaries, evaluating a local versus registry or Git module, defining environment and state separation, reviewing workspace use, or explaining why one change affects an unrelated environment. Load `terraform-state` for backend, locking and state-surgery procedure.

## Module model

| Concept | Role | Boundary question |
|---|---|---|
| Root module | The directory where the user runs the CLI; owns the backend and the plan | Which environment and account does it target? |
| Child module | A reusable or composed group of resources called with `module` | What contract does it expose, and who owns its lifecycle? |
| Local module | A path within the repository | Is it versioned with the caller or independently? |
| Registry module | A published module with a version constraint | Is the publisher trusted, and is the version pinned? |
| Git or private module | A repository or private registry source | Is the ref immutable, and is access auditable? |
| Provider configuration | Authentication, region, account and aliases | Is it passed explicitly or inherited by accident? |
| Variable | Caller-supplied input | Is it required, validated and free of hidden environment defaults? |
| Output | Exposed result | Does it leak a secret or create cross-module coupling? |

Rules:

- A module should have one reason to change. A module that mixes network, database and application resources is hard to review and hard to reuse.
- Pass providers explicitly when a module needs a non-default region, account or role. Implicit inheritance is a common source of resources in the wrong account.
- Do not hide the environment or account in a module default. It should be visible at the root or in a clearly named environment composition.
- Pin registry and Git modules to a version or immutable ref; "latest" is not a version.
- Keep variables minimal and validated. Every input is part of the contract and must be supported.
- Outputs should expose what a caller needs, not the entire internal object graph.
- A module upgrade is a code change: read the changelog, check variable and output changes, and plan before adopting.

## State model

State is a JSON mapping plus metadata. It is not a backup, not a source of truth for configuration, and not safe to edit by hand.

| State boundary | Use when | Risk |
|---|---|---|
| One state per environment and account | Environments must not share blast radius | More states to wire and secure |
| One state per lifecycle layer | Network, data and application layers change at different rates | Cross-state references add coupling |
| One state per team or service | Ownership and permissions are service-scoped | Shared platform resources need a home |
| One state for everything | Small, single-owner project | A change can touch unrelated resources; slow plans |
| Workspaces | Same configuration, lightweight environment variants | Weak isolation; easy to target the wrong workspace |
| Separate root modules | Strong environment, account or approval separation | More duplication and promotion work |

Guidance:

- Separate production from non-production at least at the state and identity boundary.
- Prefer separate root modules or accounts over workspaces when isolation, approval or credentials differ. Workspaces share a backend and configuration; they are not a tenancy boundary.
- Split by lifecycle and ownership, not by file convenience. A state that contains both a long-lived database and a frequently replaced application is a blast-radius problem.
- Keep state access least-privilege. A plan role needs read; an apply role needs write; humans should not routinely hold either.
- Use remote state with locking and encryption where more than one person or pipeline can change the configuration.
- Treat cross-state data sources as an API: they create a dependency on another state's outputs and failure modes.
- Never copy state between environments to "promote" a change. Promote configuration and let each environment plan its own result.

## Environment and composition patterns

| Pattern | Shape | Fit | Watch |
|---|---|---|---|
| Environment directories | `envs/prod`, `envs/staging`, each a root module | Clear isolation and approval | Duplication must be managed with shared modules |
| Composition root | One root calls network, data and app modules | Readable for a bounded system | Can become a large blast radius |
| Layered roots | Network root, data root, app root with outputs | Independent change cadence | Cross-state references and ordering |
| Workspaces | One configuration, multiple state instances | Ephemeral or near-identical variants | Accidental target and shared backend |
| Terragrunt or wrapper | Generated roots and remote state | Many similar environments | Extra tooling and hidden defaults |
| Stacks or platform workspaces | Platform-managed grouping | Supported platform workflows | Verify the installed version and feature maturity |

There is no universal layout. Choose the smallest boundary that gives the required isolation, review and recovery, and write down why.

## Drift and ownership

- Drift is a difference between state, configuration and the real object. Refresh before judging it.
- Provider normalization can look like drift; compare the actual attribute, not only the diff.
- Console changes need an owner and either reconciliation, import or a documented exception.
- A scheduled plan is detection, not correction. Do not auto-apply a drift plan without review.
- If a resource is unmanaged, decide whether to import it, delete it or leave it with an owner. "Unknown" is a finding, not a stable state.

## Review checklist

- [ ] Root modules map to environments, accounts and approval boundaries.
- [ ] Every module has a clear contract, owner and version or immutable ref.
- [ ] Providers are passed explicitly where account, region or role differs.
- [ ] No environment or account is hidden in a module default.
- [ ] State is remote, encrypted, locked and access-controlled where collaboration exists.
- [ ] State boundaries follow lifecycle and ownership, not file layout.
- [ ] Workspaces are not used as a substitute for isolation.
- [ ] Cross-state references are intentional and documented.
- [ ] Drift ownership and reconciliation path are defined.
- [ ] Backend and state operations are routed to `terraform-state`; this review did not mutate state.

## Sources

Opened 2026-12-08.

- HashiCorp, *Modules overview*, v1.17.x: https://developer.hashicorp.com/terraform/language/modules
- HashiCorp, *Terraform state*, v1.17.x: https://developer.hashicorp.com/terraform/language/state
- HashiCorp, *Provider requirements*, v1.17.x: https://developer.hashicorp.com/terraform/language/providers/requirements
- OpenTofu, *Provider requirements*, v1.13.x: https://opentofu.org/docs/language/providers/requirements/

State layout, backend features and workspace behavior are version- and platform-dependent. Verify the installed CLI and backend documentation.
