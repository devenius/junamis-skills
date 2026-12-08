# Environment contract

## When to load this reference

Load when you are inventorying environments, building a parity matrix, deciding which differences are legitimate, documenting configuration precedence, or writing the drift check. It supplies the contract template; the main skill supplies the workflow and boundaries.

## Environment inventory

Complete one row per environment, including ephemeral classes.

| Field | What to record | Why it matters |
|---|---|---|
| Name | Stable identifier used by tooling | Ambiguous names cause wrong-target changes |
| Class | Local, test, preview, staging, production, recovery, sandbox | Sets data and access expectations |
| Purpose | The decision this environment supports | Prevents environments that exist by accident |
| Target | Cluster, namespace, account, host or platform project | Names the blast radius |
| URL | Exact base URL or none | Verification and access scope |
| Artifact source | Registry, store and identity rule | Parity depends on one build |
| Config sources | Ordered list, lowest to highest precedence | Makes the effective value explainable |
| Secret source | Store, reference form, identity | Separates values from references |
| Data | Store, classification, seeding and retention | Prevents production data in lower environments |
| Network | Ingress, egress, private endpoints | Explains reachability differences |
| Access | Who reads config, deploys and approves | Configuration change is production authority |
| Lifetime | Persistent or TTL with cleanup owner | Prevents sprawl |
| Owner | Team accountable, not a person who may leave | Drift needs an owner |
| Promotion order | Previous and next environment | Defines the release path |

If two environments share one name in different systems, record the mapping. "Staging" in the CI platform and "staging" in the cloud account may not be the same target.

## Parity matrix

Mark each dimension as invariant, allowed difference or unknown. Unknown is a finding, not a pass.

| Dimension | Local | Test | Preview | Staging | Production | Recovery |
|---|---|---|---|---|---|---|
| Artifact identity | Build output | Build output | Same digest under test | Promoted digest | Promoted digest | Last known-good |
| Runtime and OS base | Project runtime | Pinned | Same as staging | Pinned | Pinned | Pinned |
| Dependency lock | Lockfile | Lockfile | Lockfile | Lockfile | Lockfile | Lockfile |
| Config schema | Same schema | Same schema | Same schema | Same schema | Same schema | Same schema |
| Endpoints | Local | Test doubles | Preview endpoints | Staging endpoints | Production endpoints | Recovery endpoints |
| Credentials | Local or none | Ephemeral | Scoped preview | Scoped staging | Scoped production | Recovery scope |
| Capacity | Minimal | Minimal | Quota | Production-like | Production | Recovery-sized |
| Feature flags | Developer set | Test set | Change-specific | Pre-production set | Production set | Recovery set |
| Data | Fixtures | Fixtures | Sanitized subset | Sanitized or synthetic | Real | Restored copy |
| Log level | Debug allowed | Info | Info | Info | Info or bounded debug | Info |
| Schema version | Current | Current | Current | Current or expand | Current | Compatible |
| Network boundary | Loopback | Isolated | Isolated | Isolated | Public and private | Isolated |

Invariant means a difference is a defect. Allowed difference means the value may differ but must appear in the register. Unknown means the comparison has not been made.

## Allowed-difference register

Every legitimate difference gets an entry. An unregistered difference is drift.

| Field | Example shape | Rule |
|---|---|---|
| Key or dimension | `DATABASE_URL`, `replicas`, `log.level` | Use the config key, not a vague area |
| Environments | Staging versus production | Name both sides |
| Reason | Different endpoint or capacity | Explain why parity is wrong here |
| Owner | Team or role | Someone accepts the difference |
| Approval | Change or review reference | Shows the difference was reviewed |
| Expiry | Date or `permanent` | Temporary exceptions must expire |
| Compensating control | Isolation, scoping, monitoring | Required when the difference raises risk |
| Detection | How the difference is asserted | The parity check should know it is allowed |

Examples of usually legitimate differences: endpoint hostnames, capacity, credentials scoped per environment, log verbosity within a bounded range, feature-flag state during a controlled rollout, and data classification.

Examples that are defects, not allowed differences: a different artifact digest for one commit, a missing required key, a production credential in a lower environment, debug mode in production, an unregistered database, or a schema version that the old code cannot read.

## Configuration precedence

Write the order once and test it. A common portable order is defaults, committed per-environment file, platform-managed values, runtime variables or mounted files, then an explicit one-off override.

| Layer | Good use | Risk |
|---|---|---|
| Built-in defaults | Safe non-secret values | A dangerous default becomes invisible |
| Committed environment file | Non-secret, reviewable settings | Secrets committed by mistake |
| Deployment-platform values | Environment-specific endpoints and flags | Console edits invisible to review |
| Runtime variables or files | Injection from the platform identity | Last-writer-wins ambiguity |
| Command-line override | One-off diagnosis or migration | Undocumented and unrepeatable |

Rules:

1. Document the effective order next to the schema and in the environment README.
2. Log the winning source by key name at startup, never the value.
3. Reject a conflict between layers for security-relevant keys instead of silently choosing.
4. Do not let a lower layer override a higher one by accident of load order.
5. Test the order with a known key set in a non-production environment.

Platform behavior differs. Docker Compose, for example, documents the shell environment as higher precedence than `--env-file`, which is higher than the project `.env` file; Kubernetes resolves ConfigMaps, Secrets, environment variables and mounted files through its own rules. Verify the detected mechanism before claiming an order.

## Drift as a delivery concern

Drift is any difference between the declared environment and the effective one, including console edits, hotfixes, manual secret changes and host files.

| Drift type | Detection | Response |
|---|---|---|
| Configuration value changed in the platform | Render and diff against version control | Fold back or revert; record who changed it |
| Host file or package changed | Configuration inventory and package baseline | Rebuild the host from the declared image |
| Secret rotated outside the process | Reference version and rotation record | Update the record; verify consumers |
| Resource added manually | Inventory or IaC plan | Import, codify or remove |
| Preview environment past TTL | TTL listing and quota report | Destroy through the platform |
| Schema changed without a migration record | Schema version comparison | Block promotion; reconcile |

Make the drift check routine and its output retained. A drift check that runs only during an incident is archaeology, not control.

## Rendered diff protocol

1. Render each environment with secrets replaced by a fixed placeholder or a key-name-only marker.
2. Normalize ordering and omit volatile fields such as timestamps and generated IDs.
3. Compare the non-secret key set and types first, then values.
4. Mark registered differences as expected; fail on everything else.
5. Record environment names, renderer version, commit and result.
6. Never attach a raw rendered file that contains a secret value.

A diff that cannot distinguish "allowed" from "unexpected" will be ignored. Keep the register machine-readable where the project supports it.

## Contract checklist

- [ ] Every environment class has an owner, purpose, target, data rule and lifetime.
- [ ] Parity dimensions are marked invariant, allowed or unknown.
- [ ] Every allowed difference has a reason, owner, approval, expiry and detection.
- [ ] Configuration precedence is one documented order.
- [ ] A rendered diff exists for at least one promotion pair.
- [ ] Drift detection is routine and its output is retained.
- [ ] The contract names the previous known-good configuration set.
- [ ] No secret value appears in the inventory, matrix or diff.

## Sources

- The Twelve-Factor App, *Config*, 2017. https://12factor.net/config — accessed 2026-12-08.
- The Twelve-Factor App, *Build, release, run*, 2017. https://12factor.net/build-release-run — accessed 2026-12-08.
- Kubernetes, *ConfigMaps*, living. https://kubernetes.io/docs/concepts/configuration/configmap/ — accessed 2026-12-08.
- Kubernetes, *Secrets*, living. https://kubernetes.io/docs/concepts/configuration/secret/ — accessed 2026-12-08.
- Docker, *Variable interpolation and precedence in Compose*, living. https://docs.docker.com/compose/how-tos/environment-variables/variable-interpolation/ — accessed 2026-12-08.
- GitHub, *Managing environments for deployment*, living. https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments — accessed 2026-12-08.
- GitLab, *Environments*, living. https://docs.gitlab.com/ci/environments/ — accessed 2026-12-08.
- NIST, *SP 800-218, SSDF Version 1.1*, 2022-02-03. https://csrc.nist.gov/pubs/sp/800/218/final — accessed 2026-12-08.
