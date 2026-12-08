# Immutable release and provenance

## When to load this reference

Load when you are sequencing build, attestation, tag, GitHub release and verification, or when you need to decide whether an artifact, attestation or release is actually immutable and verifiable.

## Release sequence

1. **Freeze.** Commit SHA, version, intended tag and target environment are recorded.
2. **Build once.** One job produces the artifact; tests and scans run against that build.
3. **Publish by digest.** The registry receives the bytes and returns a digest; a package registry receives one version.
4. **Attest.** Generate provenance for the digest, and an SBOM attestation if the project produces an SBOM.
5. **Draft the release.** Create a draft GitHub release for the tag and commit.
6. **Attach assets.** Upload every binary or archive and record each digest.
7. **Verify before publication.** Compare asset digests with the approved digest and check the attestation subject.
8. **Publish.** Publish the release. With immutable releases enabled, the tag and assets lock.
9. **Verify after publication.** Run the consumer commands and record the result.
10. **Deploy the same digest.** The deployment consumes the published digest; it does not rebuild.

A tag is a label on a commit, not an artifact. A GitHub release bundles a tag, notes and assets. Neither one proves the asset was built from that commit; provenance does.

## Artifact identity

| Artifact | Primary identity | Weak identity to reject |
|---|---|---|
| Container image | `sha256:` digest | `latest`, branch name, short SHA |
| npm package | Version plus tarball integrity | Version alone after a republish |
| Binary or archive | SHA-256 digest of the file | File name or build number |
| SBOM | Digest of the SBOM file plus subject digest | Manifest-only SBOM |
| GitHub release asset | Asset digest and immutable release record | Release title or tag alone |

## Artifact attestations

GitHub artifact attestations are signed claims that bind a subject (name and digest) to a predicate such as SLSA build provenance or an SBOM.

- Public repositories use the Sigstore Public Good Instance; private repositories use GitHub's Sigstore instance, which has no public transparency log.
- `actions/attest` generates provenance by default, an SBOM attestation when `sbom-path` is supplied, or a custom predicate.
- Typical permissions are `id-token: write`, `attestations: write` and `contents: read`; add `packages: write` for image push and `artifact-metadata: write` only when linked-artifact storage records are wanted.
- GitHub documents artifact attestations as SLSA v1.0 Build Level 2 by itself; a reusable workflow that isolates the build can support Level 3.
- Availability: public repositories on current plans; private or internal repositories on GitHub Enterprise Cloud; not supported on GHES.

Attestations are evidence about origin and build instructions. They do not prove the software is free of vulnerabilities.

## Immutable releases

When immutable releases are enabled for a repository or organization:

- The Git tag is locked to a commit and cannot be moved or deleted while the release exists.
- Release assets cannot be modified or deleted.
- The title, notes, prerelease flag and latest flag can still be edited.
- Creating the release generates a release attestation covering the tag, commit and assets.
- Deleting the release allows the tag to be deleted, but the tag name cannot be reused.
- Repository deletion and recreation does not free the tag name.

Because assets lock at publication, the documented flow is draft first, attach all assets, then publish. Do not publish a draft until every asset is present and verified.

## Tag and release rules

- Create the tag from the frozen commit, not from a moving branch.
- Protect release tags with a repository ruleset or tag protection so only the release job or authorized people can create or move them.
- Do not reuse a version or tag. A failed release gets a new patch.
- Do not move a tag to "fix" an asset. Publish a new release.
- Keep the previous known-good release and its assets available for the rollback window.
- Record the release URL, tag, commit, asset digests and attestation IDs in the release record.

## Verification commands

```bash
gh release verify <tag>
gh release verify-asset <tag> <local-artifact>
gh attestation verify <artifact> -R <owner>/<repo>
gh attestation verify oci://<registry>/<image>:<tag> -R <owner>/<repo>
gh attestation verify <artifact> -R <owner>/<repo> --format json
```

Resolve an image tag to its digest and compare that digest with the approved artifact; the tag is only a lookup key. A tag reference alone is not an identity.

- `gh release verify` checks that the release exists and is immutable.
- `gh release verify-asset` compares a local file to a release asset. It cannot verify the automatically generated source zip or tarball.
- `gh attestation verify` checks the signature and identity against the expected repository.
- Both commands require network access and an authenticated `gh` for private resources.

If a command is unavailable in the installed `gh` version or the feature is unavailable on the edition, record the gap; do not describe the release as verified.

## Consumer policy

A verification command is only useful if a consumer or gate acts on it. Define:

- Which repository, workflow and commit are allowed to produce the artifact.
- Which predicate types are required (provenance, SBOM).
- Which digest or version is expected.
- What happens when verification fails (block promotion, block admission, alert).
- Who can grant a time-boxed exception.

Without a gate, attestations are informational evidence, not a control.

## Sources

- GitHub Docs, *Artifact attestations* — SLSA level, Sigstore and verification. https://docs.github.com/en/actions/concepts/security/artifact-attestations — accessed 2026-12-08.
- GitHub Docs, *Using artifact attestations to establish provenance for builds* — permissions and commands. https://docs.github.com/en/actions/how-tos/secure-your-work/use-artifact-attestations/use-artifact-attestations — accessed 2026-12-08.
- GitHub Docs, *Immutable releases* — locked tags, assets and release attestation. https://docs.github.com/en/code-security/supply-chain-security/understanding-your-software-supply-chain/immutable-releases — accessed 2026-12-08.
- GitHub Docs, *Managing releases in a repository* — draft-first flow and asset attachment. https://docs.github.com/en/repositories/releasing-projects-on-github/managing-releases-in-a-repository — accessed 2026-12-08.
- GitHub Docs, *Verifying the integrity of a release* — `gh release verify` and `gh release verify-asset`. https://docs.github.com/en/code-security/how-tos/secure-your-supply-chain/secure-your-dependencies/verify-release-integrity — accessed 2026-12-08.
- `actions/attest` v4.2.2 README — modes, inputs and permission requirements. https://github.com/actions/attest — accessed 2026-12-08.
- SLSA, *Build track basics v1.2* — L1–L3. https://slsa.dev/spec/v1.2/build-track-basics — accessed 2026-12-08.
