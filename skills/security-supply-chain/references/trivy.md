# Trivy for supply-chain evidence

## When to load this reference

Load when you operate Trivy to inventory an artifact or repository, when you set ignore or exit-code policy, or when a Trivy result is being turned into an exposure decision. This file records tool behavior. `security-supply-chain` owns the interpretation: read `SKILL.md`, [triage](triage.md) and [provenance](provenance.md) for the reachability and evidence method.

## Targets

| Command | Target | Useful for | Caveat |
|---|---|---|---|
| `trivy image` | Container image | Shipped OS and language packages | Sees every layer, including build-stage leftovers copied in; knows nothing about runtime |
| `trivy fs` | Filesystem or project directory | Lockfiles, language dependencies, local config | Resolves from files present, not from what is deployed |
| `trivy repo` | Remote git repository | Source-tree inventory | Same limits as `fs` after clone |
| `trivy config` | IaC: Terraform, Helm, Kubernetes manifests, Dockerfile, CloudFormation | Misconfiguration checks | The checks bundle version decides what is detected |
| `trivy k8s` | Live Kubernetes cluster | Cluster posture and running images | Needs cluster access; it is a snapshot, not continuous runtime monitoring |
| `trivy rootfs` | Unpacked root filesystem | Image contents without a registry | You must provide a faithful unpack |
| `trivy sbom` | Existing SBOM | Match a known inventory to the advisory DB | Inherits every gap in the SBOM |

Scanners are selected with `--scanners vuln,secret,misconfig,license`. Defaults differ by target; confirm for the installed version rather than assuming.

## Vulnerability and SBOM databases

- Trivy uses an OCI-distributed vulnerability database, plus a separate Java database for JARs and a checks bundle for misconfiguration policies. It is refreshed independently of the Trivy binary.
- The database aggregates many advisory sources. A CVE appearing there is an aggregation, not an independent confirmation. Verify the advisory, the affected range and the distribution's backport status at the original source before stating impact.
- Freshness is evidence. Record the database version or digest and the update time alongside the scan. A stale database both misses new advisories and keeps withdrawn ones.
- `--skip-db-update` uses the cached database. It is for reproducibility and air-gapped runs, not a way to silently run months-old data.
- Air-gapped operation: mirror the database OCI artifacts into an internal registry, point Trivy at that registry, pre-pull, then scan with updates skipped. Confirm the exact repository environment variables and flags against the installed version and the air-gap documentation.

## `--ignore-unfixed`

- Verified behavior: `--ignore-unfixed` is shorthand for `--ignore-status affected,will_not_fix,fix_deferred,end_of_life`. It keeps only vulnerabilities with a "fixed" status.
- It reduces noise but hides real risk. An unfixed critical vulnerability that needs a compensating control is exactly what triage should see.
- Policy: use it to shrink a gating set only when the residual list is reviewed with an owner. Never make it a global default that turns the dashboard clean. Prefer explicit `--ignore-status` when you mean one status.

## `.trivyignore` policy

- Plain `.trivyignore`: one ID per line, `#` comments, optional expiry (`CVE-2019-14697 exp:2023-01-01`).
- YAML ignore file (experimental; pass it with `--ignorefile`): fields `id`, `paths`, `purls` (vulnerabilities only), `expired_at` and `statement`.
- Policy:
  - Every entry has a statement, an owner, a ticket and an expiry.
  - Scope by path or purl where possible, not globally.
  - Prefer VEX for "not affected" claims, which Trivy can consume, over a bare ignore.
  - Audit what is hidden with `--show-suppressed`, and fail a periodic job on expired entries.
  - Never ignore by severity wildcard.
- An ignore is a risk acceptance, not a fix. It must appear in the report as residual risk.

## Exit-code gating

- `--exit-code <n>` returns nonzero when findings at the selected `--severity` exist. It is normally combined with `--severity HIGH,CRITICAL`.
- Confirm which scanners honor the exit code in the installed version. A misconfiguration gate may need different handling from vulnerability gating.
- Gate on a reviewed, stable set. A gate that always fails gets disabled; a gate that never fails is decoration.
- Keep the JSON or SARIF artifact even when the gate passes, so a later reviewer can retest.

## Why an image scan is not a runtime exposure decision

A scan answers "which vulnerable package versions are present in this artifact". It does not answer "is this exploitable here".

- The image contains packages that are never loaded, code paths that are not reachable, and fixes already backported by the distribution.
- It does not know runtime privilege, seccomp, non-root, read-only filesystem, network policy, or whether an attacker can reach the service at all.
- Conversely it misses runtime-only mounts, sidecars, host packages and configuration drift.
- The decision needs: is the vulnerable function called, with attacker-controlled input, at what privilege, exposed to what network? Those are the questions in [triage](triage.md).
- Record not-affected status from a maintainer or distribution VEX statement, never from scanner silence.

## Verification checklist

- [ ] Target command matches the artifact under review (image digest, not a tag).
- [ ] Trivy version and database version/date recorded.
- [ ] Scanners explicitly selected and their output separated.
- [ ] Every ignore has a statement, owner and expiry; `--show-suppressed` reviewed.
- [ ] Exit-code gate tested with a known-failing and a known-passing artifact.
- [ ] Artifact retained (JSON/SARIF/SBOM).
- [ ] Each vulnerability mapped to a reachable path or explicitly marked unverified.
- [ ] Unscanned targets and stale-database risk stated.

## Sources and versions

- Trivy **0.77.0**, released 2026-12-01. Apache-2.0. Checked 2026-12-09.
- Documentation: <https://trivy.dev>; releases <https://github.com/aquasecurity/trivy/releases>.
- Filtering, severity, `--ignore-unfixed`, `.trivyignore` and `.trivyignore.yaml`: <https://trivy.dev/latest/docs/configuration/filtering/> (opened 2026-12-09).
- Air-gapped operation: <https://trivy.dev/latest/docs/advanced/air-gap/>.
- Aqua's commercial offerings are separate from the OSS CLI. Record the license and do not assume enterprise features.

Flags and defaults change between releases. Confirm against `trivy --help` for the installed version before quoting a command as current.
