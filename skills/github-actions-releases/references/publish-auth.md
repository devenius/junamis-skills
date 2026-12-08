# Publish authentication

## When to load this reference

Load when you are choosing how a release job authenticates to a package registry, container registry or cloud, or when a stored publish token needs to be replaced with federated or short-lived authority.

## Decision order

Prefer, in order:

1. OIDC federation with the registry or cloud, scoped to the repository, ref and environment.
2. GitHub App installation token for cross-repository automation.
3. Environment-scoped secret behind required reviewers.
4. `GITHUB_TOKEN` with the narrowest package or content scope.
5. Personal access token only as a documented last resort.

The order reflects lifetime and blast radius, not convenience. A long-lived token that can publish to the production namespace is production authority and needs the same approval as a deploy.

## Mechanism comparison

| Mechanism | Lifetime | Scope | Best use | Main risk |
|---|---|---|---|---|
| OIDC federation | Job-length | Provider trust policy | Cloud deploy, npm/PyPI trusted publishing | Over-broad subject or audience condition |
| GitHub App token | Short, renewable | Installation and repository selection | Cross-repo release automation | Private key custody and app permissions |
| Environment secret | Long until rotated | The secret's own scope | Registry without OIDC | Human-readable by anyone who can edit workflows; rotation burden |
| `GITHUB_TOKEN` | Job-length | Current repository | GitHub Packages, releases in the same repo | Cannot reach other repositories; still needs least privilege |
| Personal access token | Long | User's scopes and repositories | Last-resort manual automation | Tied to a person, broad, easily leaked |

Repository write access implies the ability to read repository secrets. A secret stored at repository scope is therefore readable by anyone who can change a workflow, even if the workflow does not reference it. Environment secrets behind required reviewers reduce that exposure for release jobs.

## OIDC trusted publishing

Registry trusted publishing binds a package to a specific CI workflow identity. For npm, the documented configuration includes organization or user, repository, workflow filename, optional environment and allowed actions. The workflow needs `id-token: write`. npm automatically generates provenance for supported public repositories and public packages when publishing through trusted publishing.

Design rules:

- Bind the trusted publisher to the exact workflow file and, where supported, the environment.
- Enable an environment with required reviewers for the publish job.
- Restrict or disable traditional token publishing after trusted publishing works.
- Prefer staged publishing where the registry supports it, so a maintainer approves the package before it becomes public.
- Verify the first publish promptly; some registries expire an unvalidated configuration.
- Self-hosted runners may not be supported; confirm the provider's current support matrix.

The same pattern applies to other registries that implement OpenSSF trusted publishers, but the field names and support differ. Read the provider's documentation rather than translating npm fields.

## `GITHUB_TOKEN` for GitHub Packages and releases

- `packages: write` permits publishing packages in the current repository.
- `contents: write` permits creating releases and tags.
- The token is scoped to the repository that runs the workflow; it cannot publish to a different repository's packages.
- The token expires with the job. A job that publishes and then deploys should not share one broad token; split the jobs.
- If the package namespace is organization-wide, confirm the repository has permission to publish there.

## Environment secrets

Use an environment secret when the registry has no OIDC support:

- The secret is available only to jobs that declare the environment and pass its rules.
- Required reviewers gate access, but the value is still long-lived.
- Store the minimum-scope token, not an account-wide admin token.
- Record the owner, creation date, rotation interval and revocation path in the credential inventory.
- Rotate after any workflow change that could have exposed it.

## GitHub App tokens

A GitHub App installation token is short-lived, fine-grained and not tied to a person. Use it when a release must write to another repository or organization. Protect the app private key in a secret store, scope the installation to the minimum repositories and permissions, and rotate the key on a schedule.

## Personal access tokens

Avoid for release automation. If unavoidable:

- Use a fine-grained token with the minimum repository and permission set.
- Store it as an environment secret, never a repository-wide secret.
- Record the human owner and an expiry.
- Rotate on personnel change and after any suspected exposure.
- Prefer a service account or app so the release does not stop when a person leaves.

## Permission matrix for a release workflow

| Job | Permissions | Environment | Credential |
|---|---|---|---|
| Build and test | `contents: read` | None | None |
| Publish package | `contents: read`, `packages: write` or `id-token: write` for trusted publishing | Release environment | `GITHUB_TOKEN` or OIDC |
| Publish container | `contents: read`, `packages: write`, `id-token: write`, `attestations: write` | Release environment | Registry login plus OIDC for attestation |
| Create GitHub release | `contents: write` | Release environment | `GITHUB_TOKEN` |
| Deploy | Provider-specific short-lived token via OIDC | Production environment | Federated role |

No job should hold both untrusted-code execution and publish authority.

## Leak response

If a publish credential may be exposed:

1. Stop the workflow and revoke the credential.
2. Assess what it could publish, deprecate or delete.
3. Audit registry and repository publications for the exposure window.
4. Rotate dependents and update the credential inventory.
5. Publish a security note if a malicious version may have shipped.
6. Hand lifecycle and redaction to `security-secrets`.

Never print the value, test it against the registry, or paste it into a ticket.

## Sources

- GitHub Docs, *GITHUB_TOKEN* — scope and lifetime. https://docs.github.com/en/actions/concepts/security/github_token — accessed 2026-12-08.
- GitHub Docs, *Secrets* — repository, organization and environment scope. https://docs.github.com/en/actions/concepts/security/secrets — accessed 2026-12-08.
- GitHub Docs, *Managing environments for deployment* — environment secrets and reviewers. https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments — accessed 2026-12-08.
- GitHub Docs, *OpenID Connect reference* — `id-token: write` and claims. https://docs.github.com/en/actions/reference/security/oidc — accessed 2026-12-08.
- npm Docs, *Trusted publishing with OIDC* — configuration, provenance and limits. https://docs.npmjs.com/trusted-publishers — accessed 2026-12-08.
- `actions/attest` v4.2.2 README — permissions for attested publication. https://github.com/actions/attest — accessed 2026-12-08.
