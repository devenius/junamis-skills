# Maintenance and upstream feedback

## 1. Cadence

Re-verification intervals are maintenance targets, not expiry dates. A security advisory, a major release or a verified consumer report can trigger an earlier review.

| Class | Days | Examples |
|---|---:|---|
| Security, authentication, fast-moving frameworks | 90 | security-*, authentication-*, nextjs, fastapi, medusa |
| External skill recommendations, hosted platforms | 90 | catalog/external-skills.yaml, vercel, supabase, cloudflare |
| Infrastructure and database tooling | 180 | kubernetes, terraform, postgresql, redis, netdata, dbgate |
| Stable language fundamentals and engineering principles | 365 | `sql`, `cpp`, `software-engineering`, `software-architecture` |

Records: `catalog/quality.yaml` carries evidence and review-cadence fields; `catalog/external-skills.yaml` carries `last_verified` and `review_after` per recommendation.

## 2. Triggers and actions

| Trigger | Action | Owner |
|---|---|---|
| Technology major release | Re-check the affected tier-A skills | Integrator |
| Source unreachable | Mark stale, find a replacement primary source | Integrator |
| Security advisory | Triage severity, open a security issue, patch guidance | Owner |
| License change | Update the external entry, disable if needed | Owner |
| Abandoned technology | Add a maintenance warning, plan migration guidance | Integrator |
| Selector moved | Re-verify, update or disable | Integrator |
| Contradiction report | Reproduce, decide the correct advice, fix both sides | Family owner |
| Wrong activation | Reproduce with a prompt, tighten description/negative conditions | Family owner |
| Context inefficiency | Measure lines/tokens, move depth into references | Family owner |

## 3. Feedback from consumers

Issue templates live in `.github/ISSUE_TEMPLATE/` for nine categories: technical correction, missing knowledge, version incompatibility, security concern, skill activation, composition conflict, external recommendation, evaluation improvement and new skill proposal.

Every template requires affected skill IDs, the consumed revision, an environment, a reproduction or equivalent evidence, and a redaction confirmation. Reports must never contain private application source, credentials, customer data or secrets. Issue submission automation belongs to Junamis Orchestration, not to this repository; this repository only defines the templates.

## 4. External recommendations

- Every entry is optional, disabled and unbundled.
- `license_scope` says whether a license applies to the repository or to individual skills; `per_skill_license_checked` records whether a skill-folder license was actually inspected.
- An entry with `license: null` must stay `license_scope: unknown` and `per_skill_license_checked: false`.
- `repository_group` lets one upstream check refresh every selector from the same repository.
- A `moved` or `needs-recheck` selector must explain the change in its evidence.
- No upstream content is copied, adapted or installed.
- The JSON Schema keeps the new fields optional for backward compatibility, but `validate-external.mjs` requires them on every entry: a missing `repository_group`, an unknown-scope license, or a `review_after` that is not exactly 90 days after `last_verified` is an error.
- `overlap_with_first_party` is derived from `applies_to` for human-readable display; it is not an independent overlap analysis.

## 5. Contradiction and drift prevention

- `pnpm check` is mandatory on every change.
- Marker normalization runs whenever a family becomes fully ready.
- Family entries are re-read when any child is promoted.
- Quarterly scan for "planned" prose attached to ready IDs (the automated normalizer covers backticked markers; prose needs review).
- Count-dependent validators are updated by the integration owner in the same batch as the catalog change.

## Quality promotion

Evidence levels are cumulative and recorded per dimension in `catalog/quality.yaml`:

- **Q2 structural:** `pnpm check` passes.
- **Q3 reviewed:** only with a cited review record (a batch-level review is `scope: per_batch`, not a per-skill empirical test).
- **Q4 example-verified:** only with an L1 artifact for that skill. "Verified" here means at least one example was actually executed (status `executed`), not that every behavior was proven.
- **Q5 technically tested:** only with a disposable-environment result.
- **Q6 agent-evaluated:** optional L2 experiment, never `verified`.
- **Q7 maintained:** an orthogonal state on top of the achieved level, not a shortcut past Q4–Q6.

Promotion is a recorded override with `evidence`, `artifact` and `verified_at`; it is never automatic. A source that goes stale downgrades the affected dimension at the next review. New execution evidence is recorded as a claim in `claims[]` (see `docs/authoring.md`); the override form remains for legacy records and cannot satisfy execution dimensions once `claim_policy.enforce` is true.
