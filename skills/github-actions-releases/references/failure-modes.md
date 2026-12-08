# Failure modes and recovery

## When to load this reference

Load when a release was published with the wrong artifact, an approval was bypassed, a tag moved, a version was duplicated, an attestation failed verification, or a registry publication must be corrected.

## Decision rule

For a release that is already public:

- Prefer a new patch over deleting or moving anything.
- Never move an immutable or protected tag.
- Never reuse a version or tag name.
- Deprecate or yank only within the registry's documented window and with explicit owner approval.
- Preserve evidence and assume the published bytes were downloaded.

For a release that has not published:

- Stop the job and fix the source of the wrong identity.
- Re-run only if the run is idempotent and the digest is unchanged.
- Rebuild only when the previous artifact is known bad; record why.

## Failure table

| Failure | Symptom | Recovery |
|---|---|---|
| Wrong commit tagged | The tag points at a commit other than the approved one | Stop; do not move a protected tag; publish a new patch from the approved commit |
| Rebuild after approval | Published digest differs from the approved digest | Withdraw the artifact if possible, publish the approved digest, and remove the rebuild step |
| Duplicate version | Registry or release already has the version | Do not overwrite; choose a new version with the owner and record the original |
| Approval bypassed | A run reached production without the required reviewer | Freeze deploys, identify the actor and path, disable admin bypass, review the change |
| Attestation mismatch | Subject digest differs from the artifact or release asset | Treat as unverified; re-attest the exact asset or rebuild, then re-verify |
| Verification skipped | Attestation exists but no gate checks it | Add a consumer gate or label the evidence informational |
| Unsigned release | No attestation or signature | Record the gap; add attestation where supported or use a documented alternative |
| Immutable feature gap | GHES or plan lacks immutable releases | Use digest pinning, checksums and an external signature; state the gap |
| Token exposed | Publish token in a log or artifact | Revoke, rotate, audit publications, publish a security note if a bad version shipped |
| Partial publication | Image pushed but release or package missing | Re-run idempotently or publish the missing step from the same digest; do not rebuild |
| Cancelled publish | A registry write stopped midway | Inspect the registry state before retrying; publish by digest or fail closed |
| Wrong release notes | Notes describe a different change set | Edit notes if allowed; do not change the tag or assets |
| Deleted known-good asset | The rollback target is gone | Restore from the artifact store or rebuild from the recorded commit; fix retention |

## Immutable release specifics

When immutable releases are enabled:

- The tag cannot move and assets cannot be modified or deleted while the release exists.
- The title, notes, prerelease flag and latest flag remain editable.
- Deleting the release allows tag deletion, but the tag name cannot be reused.
- Draft first, attach all assets, verify, then publish.

If a wrong asset was published immutably, the only clean path is a new patch release. Do not delete the release to "free" the tag unless the owner explicitly accepts that the tag name is burned.

## OIDC failure modes

| Symptom | Likely cause | Check |
|---|---|---|
| `Unable to get ACTIONS_ID_TOKEN_REQUEST_URL` | `id-token: write` missing | Job or workflow permissions |
| Provider rejects the token | Subject, audience or issuer mismatch | Decode the token; compare with the trust policy |
| Provider accepts an unexpected repository | Wildcard subject or missing condition | Narrow to repository, ref or environment |
| Works on one branch, fails on a tag | Subject format differs by context | Use the tag or environment subject the policy expects |
| Works for old repositories, fails for new ones | Immutable subject format includes IDs | Update the trust policy to the format the repository presents |
| GHES cannot use a claim | Feature not available on GHES | Record the gap; use a supported condition |

## Verification failure handling

If `gh attestation verify` or `gh release verify` fails:

1. Do not describe the release as verified.
2. Record the command, version, artifact, repository and error.
3. Distinguish a network or authentication failure from a signature, identity or digest mismatch.
4. For a mismatch, treat the artifact as untrusted and stop promotion.
5. For an unavailable feature, record the feature gap and use the strongest available evidence.

## Claim discipline

- Do not claim an approval happened unless the environment deployment record shows it.
- Do not claim a tag is immutable unless the release page or `gh release verify` confirms it.
- Do not claim an attestation was verified unless the command ran and succeeded.
- Do not claim a version was unpublished unless the registry record shows it; prefer deprecation.
- Mark plan-, edition- and `gh`-version-dependent behavior as unverified when unknown.

## Sources

- GitHub Docs, *Immutable releases* — locking, deletion and tag reuse. https://docs.github.com/en/code-security/supply-chain-security/understanding-your-software-supply-chain/immutable-releases — accessed 2026-12-08.
- GitHub Docs, *Managing releases in a repository* — edit and delete behavior. https://docs.github.com/en/repositories/releasing-projects-on-github/managing-releases-in-a-repository — accessed 2026-12-08.
- GitHub Docs, *Verifying the integrity of a release* — verification commands and limits. https://docs.github.com/en/code-security/how-tos/secure-your-supply-chain/secure-your-dependencies/verify-release-integrity — accessed 2026-12-08.
- GitHub Docs, *OpenID Connect reference* — subject formats and claim conditions. https://docs.github.com/en/actions/reference/security/oidc — accessed 2026-12-08.
- GitHub Docs, *Managing environments for deployment* — reviewer and bypass behavior. https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments — accessed 2026-12-08.
