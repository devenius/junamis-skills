# SBOM, provenance, signing and verification gates

## When to load this reference

Load when you are generating or reviewing an SBOM, choosing CycloneDX or SPDX, adding SLSA provenance, signing an artifact, or defining what a promotion or admission gate must verify. Evidence that is not bound to the artifact digest and not checked by a gate is documentation, not assurance.

## SBOM format choice

| Format | Current line | Strengths | Watch for |
|---|---|---|---|
| CycloneDX | 1.7, released 2025-10-21, ECMA-424 | Component, service, dependency, vulnerability and formulation model; JSON, XML and Protobuf | Version-specific fields; validate against the schema you actually emit |
| SPDX | 3.0; ISO/IEC 5962:2021 covers the 2.2.1 line | Strong license and package metadata; established procurement use | 3.x profiles and relationships differ from 2.x; do not mix field names |
| Platform-native | Registry or build-platform format | Tight integration with the builder and admission | May not be portable; export to CycloneDX or SPDX if another consumer needs it |

Pick one primary format from the consumer's requirement, not from preference. If two consumers require different formats, generate both from the same component graph and bind both to the same artifact digest.

## Minimum SBOM content

| Field | Why it matters | Failure if missing |
|---|---|---|
| Supplier | Who produced the component | Cannot route a vulnerability or trust decision |
| Component name | Identity of the dependency | Name collision or typosquat is invisible |
| Version | Maps to advisories and fixed ranges | Triage is impossible |
| Unique identifier | purl, CPE or package URL | Same name across ecosystems is ambiguous |
| Cryptographic hash | Ties the component to reviewed bytes | Artifact substitution is undetected |
| Dependency relationships | Direct versus transitive and who requires whom | Cannot assess reachability or blast radius |
| SBOM author and timestamp | Provenance of the evidence itself | Cannot tell when or by what the SBOM was produced |
| License | Engineering input for review | Unknown obligations are discovered late |
| Completeness statement | Whether the inventory is complete, partial or unknown | A partial SBOM is mistaken for a full one |

An SBOM without version and identifier is an inventory list. An SBOM generated from the manifest without the built artifact may omit generated code, vendored libraries and OS packages.

## Generation and binding

1. Generate during the build, after dependencies are resolved and the artifact is assembled.
2. Generate from the artifact where the tool supports it; otherwise reconcile the manifest SBOM against the artifact contents.
3. Record the artifact digest in the SBOM subject or in the attestation that carries it.
4. Store the SBOM with the artifact, not in a separate pipeline that can drift.
5. Re-generate when the base image, OS packages or build inputs change.
6. Validate the document against its schema and parse it with a second tool before relying on it.
7. State the generator, its version and the generation point.

A useful test: take the deployed digest, fetch its SBOM, and confirm a known package and version in the running image appears in the SBOM with the same identifier.

## SLSA and provenance

SLSA is a specification for describing and incrementally improving supply-chain security. The Build track describes increasing guarantees about how an artifact was built. The summary below is for orientation; verify the current specification wording before making a compliance claim.

| Build level (summary) | Guarantee | What it does not prove |
|---|---|---|
| Build L1 | Provenance exists and describes the build | The builder is trustworthy or the provenance is hard to forge |
| Build L2 | Hosted build platform generates signed provenance | The platform is hardened against a determined insider or tenant |
| Build L3 | Hardened platform with stronger isolation and audit | The source code is correct or free of malicious dependencies |

Provenance should answer: who built it, from which repository and commit, with which build definition and parameters, using which materials, and for which subject digest.

| Provenance field | Check |
|---|---|
| Builder identity | Matches the expected CI platform and project, not a developer workstation |
| Source repository and commit | Matches the reviewed revision and protected branch |
| Build type and parameters | No unexpected script, argument or environment override |
| Materials | Base image and dependencies match the inventory |
| Subject digest | Exactly matches the artifact being promoted |
| Signature and log | Verifiable against the expected identity and transparency log |

A provenance file that is generated but never verified does not change the trust decision. Verification must compare the fields to policy, not merely check that a signature is present.

## Signing and attestation

| Approach | Identity | Strength | Operational cost |
|---|---|---|---|
| Key-based signing | Long-lived private key | Strong if the key is protected and rotated | Key storage, rotation, revocation and distribution |
| Keyless signing (for example Sigstore) | OIDC identity and short-lived certificate | Ties the signature to a workload or human identity; transparency log | Dependency on the identity provider and public-good services |
| Registry-native signing | Registry or cloud identity | Convenient inside one platform | Portability and verification semantics vary |

For keyless verification, check all of: the artifact digest, the signing identity, the issuer, the certificate validity at signing time and inclusion in the transparency log. A valid signature from an unexpected identity is a denial, not a pass.

An attestation is a signed statement about the artifact. It is only useful when the gate knows which predicate types it trusts and which values are allowed. Define the policy before enabling the gate.

## Verification gate

| Stage | What to verify | Failure behavior |
|---|---|---|
| Build completion | SBOM generated, provenance signed, artifact digest recorded | Fail the build; do not publish an un evidenced artifact |
| Promotion | Artifact digest, signature identity, provenance source and builder | Hold the artifact; require manual review with two people |
| Admission | Signature, digest, provenance policy and allowed registries | Deny the workload; alert the release owner |
| Deploy | Deployed digest matches the promoted digest | Stop the rollout and roll back |
| Runtime audit | Running digest still matches the attested digest | Alert; investigate drift before redeploying |

Decide explicitly whether verification failure is a hard deny or a time-boxed exception. An exception needs an owner, a compensating review, an expiry and a record of which artifact was admitted without verification.

## Retention and lifecycle

- Keep SBOMs, provenance and signatures for at least the rollback and audit window required by the system owner.
- Key them by artifact digest, not by build number alone.
- Retain the source commit and build definition needed to reproduce or investigate the artifact.
- Delete evidence only under the recorded retention policy; do not let a cleanup job remove the evidence for a deployed artifact.
- Re-verify old artifacts when the trust root, identity policy or signature scheme changes.

## Checklist

- [ ] One primary SBOM format is chosen from a consumer requirement, and it validates against its schema.
- [ ] Every shipped component has name, version, supplier, identifier and hash.
- [ ] Dependency relationships are present and the completeness statement is honest.
- [ ] The SBOM is generated from the artifact and bound to its digest.
- [ ] Provenance states builder, source commit, build parameters, materials and subject digest.
- [ ] Signatures are verified against an expected identity and issuer, not just "present".
- [ ] A promotion or admission gate enforces the policy and denies a mismatched artifact.
- [ ] Verification failure behavior and exception ownership are defined.
- [ ] Evidence retention covers rollback and audit.
- [ ] The gate was tested with one denied artifact, not only with a valid one.

## Sources

- SLSA specification, version 1.2, approved — <https://slsa.dev/spec/>. Accessed 2026-12-07.
- CycloneDX specification 1.7, released 2025-10-21 — <https://cyclonedx.org/specification/overview/>. Accessed 2026-12-07.
- SPDX 3.0 — <https://spdx.dev/>. Accessed 2026-12-07.
- Sigstore documentation — <https://docs.sigstore.dev/>. Accessed 2026-12-07.
- in-toto attestation framework — <https://in-toto.io/>. Edition and specification version not re-fetched; confirm before citing a predicate schema.
- NIST SP 800-218, *SSDF Version 1.1*, February 2022 — <https://csrc.nist.gov/pubs/sp/800/218/final>. Accessed 2026-12-07.
- CISA, *Software Bill of Materials (SBOM)* — <https://www.cisa.gov/sbom>. Accessed 2026-12-07.
