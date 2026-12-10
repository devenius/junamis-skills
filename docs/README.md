# Documentation map

| Document | Purpose |
|---|---|
| `architecture.md` | Repository layout, status lifecycle and determinism. |
| `authoring.md` | Ready-skill and plan authoring contract. |
| `evaluation.md` | Evaluation layers (L0/L1/L2), evidence records and opt-in runners. |
| `composition.md` | Family/capability selection and canonical homes. |
| `external-recommendations.md` | Verified optional upstream recommendations and consumption policy. |
| `maintenance.md` | Re-verification cadence, drift triggers, external-recommendation hygiene and consumer feedback templates. |
| `upgrading-from-v1.md` | Retrieving the historical v1.2.0 runtime and migrating skills. |
| `refactor-inventory.md` | Every v1.2.0 file with disposition, destination and owner. |
| `skill-coverage.md` | Generated ready/planned counts by category. |

The catalog is the machine-readable source of truth: `catalog/skills.yaml`. Derived files are `catalog/ready-skills.yaml` and `docs/skill-coverage.md`; regenerate them with `pnpm generate`.
