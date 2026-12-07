# Release record

Use this reference when writing the changelog, assembling the release candidate, or preparing the commands the user will run. The record is engineering evidence, not a marketing page.

## 1. Changelog structure

Follow the project's existing format. When none exists, a Keep a Changelog-style record is a reasonable default:

```markdown
# <version> (<YYYY-MM-DD>)

## Breaking
- <what changed, who must migrate, and the migration path> (<short-hash>)

## Added
- <user-visible capability> (<short-hash>)

## Changed
- <behavior or default change> (<short-hash>)

## Fixed
- <defect fixed and the observable symptom> (<short-hash>)

## Security
- <fixed vulnerability without exploit detail that would endanger users> (<short-hash>)

## Deprecated
- <what is deprecated, the replacement and the removal target> (<short-hash>)

## Removed
- <what was removed and the replacement> (<short-hash>)

## Deploy notes
- Migrations: yes | no — <files or identifiers>
- Environment variables added: <names only>
- Configuration changes: <keys and old/new defaults>
- Rollback: <plan location or explicit "not reversible because ...">
- Operator action: <none or the exact step>
```

Rules:

1. Every entry traces to a commit. If a line cannot be traced, it is removed or the missing commit is found.
2. Group by user impact. A file-by-file list is not a changelog.
3. Write the symptom, not only the internal cause: "Cart total ignored the discount code" beats "fix reducer".
4. Do not include secret values, customer data, internal hostnames or exploit details that increase risk.
5. Do not invent a date; use the release date agreed with the owner.
6. Keep an `Unreleased` section only if the project already uses one. Do not create an empty section that will drift.

## 2. Release candidate record

```markdown
# Release candidate: <version>

## Status
complete | blocked | needs-decision | failed

## Range
Branch: <name>
HEAD: <commit>
Previous release: <tag or "none">
Commits: <count> (<first>..<last>)

## Version decision
Bump: major | minor | patch | pre-release
Justification: <public contract change and affected consumer>
Uncertain commits: <hashes and why>

## Checks
Test command: <command>; result: <summary>
Build/package: <command>; result: <summary>
Consistency: manifest <version>, lockfile <version>, changelog <version>, tag target <version>

## Compatibility
Public API: compatible | breaking | unknown
CLI/config: <result>
Data/schema: <result and migration state>
Wire/events: <result>
Runtime/platform: <result>

## Deploy notes
Migrations: <list or none>
Environment variables added: <names only>
Rollback: <plan or explicit limitation>
Operator action: <none or exact step>

## Files changed by this preparation
- <manifest>
- <changelog>

## Commands for the user
<exact tag, push, publish and deploy commands, or "not applicable">

## Open questions and accepted risks
- <question>; owner: <role>; decision needed by: <date>

## Not verified
- <check>; reason; owner.
```

The user reviews this record and runs the commands. The skill does not tag, push, publish or deploy.

## 3. Version consistency

Check every source of truth the project uses:

| Source | What to confirm |
|---|---|
| Manifest | The primary version field equals the chosen version. |
| Workspace manifests | Each changed package has the intended version; unchanged packages are not accidentally bumped. |
| Lockfile | The project's own version entry matches; dependency versions were not rewritten unintentionally. |
| Changelog | The top heading names the same version and date. |
| Tag | The intended tag name follows the project convention and does not already exist. |
| Artifact | The package, image or bundle name and version match the release record. |
| Registry | The version is not already published or reserved. |
| Documentation | Install snippets or version badges that the project keeps current name the new version. |

A mismatch is a release defect even when tests pass. Fix it before handoff.

## 4. User-executed commands

Print the exact commands, with placeholders clearly marked, and state the expected effect. Adapt to the project; these are examples of shape, not a required toolchain.

```bash
# Review what will be tagged
git log --oneline <previous-tag>..HEAD
git status --short

# Tag the intended commit (user runs)
git tag -a v<version> -m "v<version>"

# Push the commit and tag (user runs)
git push origin <branch>
git push origin v<version>

# Publish to the project's registry (user runs, only if applicable)
<project publish command>

# Deploy the published artifact (user runs, only if applicable)
<project deploy command>
```

Before handing off, state:

- which commit the tag must point at;
- whether the tag is annotated or signed and why;
- which registry and channel receive the artifact;
- whether publication is staged and needs a separate human approval;
- who is authorized to run each command;
- what to verify afterward, read-only.

If the user asks the skill to run one of these, decline and explain that the action is theirs. Offer the prepared command and the verification step instead.

## 5. Registry-specific publication notes

Keep the record provider-independent, then add a conditional section only when the project publishes to a registry:

- Confirm the version is unused and the artifact is built from the frozen commit.
- Confirm provenance or signing requirements and who performs them.
- Confirm the publication is from the approved pipeline or an approved local identity.
- Confirm staged publication, if used, and the human approval that releases it.
- Never read, print or use the registry token. The user or the trusted pipeline performs authentication.

When the registry supports deprecation, prefer it over unpublishing. Name the reason, the affected range and the fixed version, and let the user run the deprecation command. Unpublish only inside the registry's documented window, only with explicit user approval, and only after checking dependents. Follow the registry's current policy, record the exact command, and never run it from this skill.

## 6. Post-release verification

After the user reports that the tag or publication happened, verify read-only:

- the tag points at the intended commit (`git tag --points-at <commit>`);
- the tag name matches the version and convention;
- the changelog heading matches the tag;
- the registry or artifact store exposes the intended version and artifact digest;
- the release record and the published notes agree;
- the deploy, if any, is verified through `devops-deployment`, not through this skill.

Record what was checked and what was not. A tag that exists is not proof that the artifact was published or deployed.

## 7. Common mistakes

- Bumping the version and forgetting the changelog, or the reverse.
- Writing a changelog from memory instead of the commit range.
- Reusing a version that is already tagged or published.
- Treating a dependency's major bump as automatically a major bump for this project, or ignoring a real public break.
- Leaving the lockfile or a workspace manifest on the old version.
- Running the tag, push or publish "to save the user a step".
- Printing a secret or a registry token in the command sheet.
- Claiming a release is ready when tests, consistency or migration rollback are unverified.
