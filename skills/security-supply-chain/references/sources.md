# Supply-chain sources and version register

## When to load this reference

Load when you need the exact edition, date or claim anchor behind a supply-chain statement, when a release record will cite a standard, or when you must re-check whether a format, specification or provider behavior has changed. This register distinguishes sources opened for this revision from editions that still need confirmation.

## Standards and specifications

| Source | Edition and date | Use in this skill | Caveat |
|---|---|---|---|
| NIST SP 800-218, *Secure Software Development Framework (SSDF)* | Version 1.1, February 2022 | Secure build, dependency and vulnerability practices | A framework of outcomes, not a product configuration. |
| NIST SP 800-161 Rev. 1, *Cybersecurity Supply Chain Risk Management Practices* | May 2022 | Supply-chain risk management across tiers | NIST flags the revision status; confirm the current revision before citing. |
| SLSA specification | Version 1.2, approved | Build levels, provenance and verification | Levels describe build integrity, not code safety. Verify current wording. |
| CycloneDX specification | 1.7, released 2025-10-21, ECMA-424 | SBOM component, dependency and vulnerability model | Field names and profiles are version-specific. |
| SPDX specification | 3.0; ISO/IEC 5962:2021 covers 2.2.1 | SBOM and license metadata | Do not mix 2.x and 3.x field names. |
| in-toto attestation framework | Current specification not re-fetched | Attestation statement and predicate model | Confirm the predicate type and schema before enforcing it. |
| Sigstore | Current documentation | Keyless signing, identity, transparency and verification | Public-good service behavior and policy can change; verify the trust root. |
| OSV schema and database | Current schema | Advisory ranges, aliases and ecosystem mapping | Aggregates sources; confirm the original advisory. |
| OpenSSF Scorecard | Current rule set not re-fetched | Repository and workflow security checks | Scores are signals, not a dependency safety proof. |
| CISA SBOM guidance | Current page and minimum-elements updates | SBOM minimum content and VEX context | Guidance is voluntary and updated; check the publication date. |

## Registry and provider documentation

| Source | Use | Version gate |
|---|---|---|
| npm audit documentation | Audit behavior and flags | Check the installed npm major; flags and output change. |
| GitHub Actions secure-use reference | Permissions, fork hazards, SHA pinning and workflow lockfiles | Check current docs; workflow lockfiles may supersede individual SHA pinning in supported repositories. |
| Package manager lockfile documentation | Frozen install, workspace resolution and overrides | Check the installed major and the repository's package manager. |
| Container registry documentation | Digest pinning, signatures, attestations and retention | Check the registry plan and feature availability. |
| Cloud provider workload identity documentation | Short-lived credentials for CI | Check the provider, trust policy and OIDC support. |

Do not present a registry feature as available on every plan or in every ecosystem. Name the registry, plan and detected version.

## Version-dependent claims

| Claim | What to verify |
|---|---|
| A lockfile prevents resolution drift | CI uses the frozen/immutable mode and no second lockfile or registry override exists. |
| A package is published by the expected maintainer | Registry page, repository link, release history and signature or provenance if available. |
| A private package cannot be resolved publicly | The exact name and scope on the public registry, and the resolver configuration in CI. |
| An action is pinned | The ref is a full commit SHA or resolved through a workflow lockfile; a tag is mutable. |
| An SBOM describes the deployed artifact | It was generated from that digest and a known artifact package appears in it. |
| Provenance is trustworthy | The builder identity, source commit, build parameters and subject digest match policy, and the signature verifies. |
| A signature is verified | A gate compares identity, issuer, digest and predicate; presence alone is not verification. |
| An advisory applies | The installed version is in the affected range read from the advisory, and the vulnerable function is reachable or the exposure is stated. |
| A fixed version exists | The advisory or release notes name it and it is published for the ecosystem. |
| A workflow lockfile is supported | The repository and CI platform documentation confirm the feature and migration path. |

## Evidence standard

A supply-chain decision is reviewable when it records:

1. the component or artifact and its digest;
2. the lockfile or inventory source and date;
3. the advisory or standard with a verified identifier and edition;
4. the reachability or verification argument;
5. the response, owner and expiry if risk is accepted;
6. the exact command, version and output, without credentials;
7. the paths and artifacts not verified.

## Re-verification checklist

- [ ] The cited edition matches the specification page, including the major version.
- [ ] CycloneDX or SPDX fields validate against the schema actually emitted.
- [ ] SLSA claims match the current specification and the builder's actual level.
- [ ] Advisory identifiers, ranges and fixed versions were opened, not recalled.
- [ ] Registry and CI claims match the detected plan, version and configuration.
- [ ] The signature and provenance gate was tested with a denied artifact.
- [ ] No scan, benchmark or audit is reported as run unless it ran.
- [ ] No credential or private package content appears in the record.

## Sources

- NIST SP 800-218, *Secure Software Development Framework (SSDF) Version 1.1*, February 2022 — <https://csrc.nist.gov/pubs/sp/800/218/final>. Accessed 2026-12-07.
- NIST SP 800-161 Rev. 1, *Cybersecurity Supply Chain Risk Management Practices for Systems and Organizations*, May 2022 — <https://csrc.nist.gov/pubs/sp/800/161/r1/final>. Accessed 2026-12-07; confirm the current revision.
- SLSA specification, version 1.2 — <https://slsa.dev/spec/>. Accessed 2026-12-07.
- CycloneDX specification 1.7, released 2025-10-21 — <https://cyclonedx.org/specification/overview/>. Accessed 2026-12-07.
- SPDX 3.0 — <https://spdx.dev/>. Accessed 2026-12-07.
- Sigstore documentation — <https://docs.sigstore.dev/>. Accessed 2026-12-07.
- in-toto attestation framework — <https://in-toto.io/>. Edition not re-fetched; confirm the current specification.
- OSV, *Open Source Vulnerabilities* — <https://osv.dev/>. Accessed 2026-12-07.
- OpenSSF Scorecard — <https://github.com/ossf/scorecard>. Edition not re-fetched; confirm the current rule set.
- CISA, *Software Bill of Materials (SBOM)* — <https://www.cisa.gov/sbom>. Accessed 2026-12-07.
- GitHub Docs, *Secure use reference* for GitHub Actions — <https://docs.github.com/en/actions/security-for-github-actions/security-guides/security-hardening-for-github-actions>. Accessed 2026-12-07.
- npm Docs, *npm audit* — <https://docs.npmjs.com/cli/commands/npm-audit>. Edition not re-fetched; confirm flags.
