# Service selection and composition

Use this when you must decide which Google Cloud skill owns a request, or whether Google Cloud is the right scope at all.

## 1. Classify before you select

Write one sentence for each:

- **What must change or be decided?** A runtime, a datastore, a control, or the overall shape.
- **What is the evidence?** A failing deployment, a cost report, an access review, a design question.
- **What is the blast radius?** One service, one project, an organization.

If the answer is "the whole estate" or the technology is not yet identified, stay in `gcp` and discover first. If it is one narrow concern with known technology, load the capability directly.

## 2. Selection table

| Request | Primary skill | Add only when |
|---|---|---|
| "Should we use GKE, Cloud Run, a VM or a function?" | `gcp-compute` | Networking or identity is part of the design: read its networking section, then `gcp-operations` for VPC/IAM. |
| "Where do we store this, and how is it replicated?" | `gcp-data` | The runtime that reads it is also in question: `gcp-compute`. |
| "Our access is too broad / our bill spiked / we need alerts." | `gcp-operations` | The cost is compute or storage driven: add `gcp-compute` or `gcp-data` for the driver. |
| "Review our GCP setup end to end." | `gcp` | Load one child per area as evidence appears; do not load all three. |
| "The GKE pods are crashing." | `kubernetes-workloads` or `kubernetes-operations` | Cluster provisioning or cloud IAM is implicated: `gcp-compute` or `gcp-operations`. |
| "Review this Terraform plan for GCP." | `terraform-changes` | The plan is ambiguous about GCP service behavior: the matching GCP child. |
| "Is our bucket public?" | `gcp-data` (design) plus `security` (control) | Remediation touches IAM: `gcp-operations`. |

## 3. Cross-domain rules

- `cloud*` owns provider-neutral reasoning: shared responsibility, managed vs self-hosted, architecture, cost, reliability. Do not repeat it here; link to it.
- `kubernetes*` owns cluster workloads, manifests, networking, security and releases. `gcp-compute` owns the choice to use GKE and the surrounding project, region and identity.
- `terraform*` owns infrastructure-as-code plan, state and modules. The GCP skills say *what* should exist; Terraform says *how it is applied safely*.
- `security*` owns threat modelling, secure design, secrets and supply chain. GCP operations owns the Google Cloud-specific control implementation.

## 4. Anti-patterns

- Loading `gcp-compute`, `gcp-data` and `gcp-operations` for one question about a single Cloud Run service.
- Answering a generic cloud-architecture question with Google Cloud product names.
- Re-teaching IAM basics inside a compute task instead of linking `gcp-operations`.
- Treating the family's `related` list as a transitive dependency.

## 5. When Google Cloud is the wrong scope

The request may be provider-neutral, on-premises, another provider, or not infrastructure at all. If the user has not committed to Google Cloud, answer at the `cloud` level first and name Google Cloud as one option with its trade-offs. Do not invent a GCP constraint for a decision that has not been made.
