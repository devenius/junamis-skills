# Caching and artifacts

## When to load this reference

Load when a dependency cache misses, a cache is stale or suspect, an artifact collides or expires, a downstream job cannot find a file, or you must decide whether data belongs in a cache, an artifact or a registry. Load it before changing a key that other workflows share.

## Cache or artifact

| Property | Cache | Artifact |
|---|---|---|
| Purpose | Reuse expensive, regenerable inputs | Preserve and share a run's output |
| Lifetime | Expires when unused or evicted | Retention period set by the repository and the upload |
| Scope | Branch, base branch and default branch rules | One workflow run |
| Mutability | A key is immutable once written; a new key creates a new entry | A name is immutable within a run in v4 and later |
| Failure behavior | A miss must fall back to a correct rebuild | A missing artifact fails the consumer |
| Sensitive data | Must not contain secrets | Must not contain secrets or personal data |
| Typical content | Package-manager download cache, compiler cache | Build output, test reports, screenshots, logs |

If the data is needed after the run for audit, review or deployment, it is an artifact or a registry object, not a cache. If losing it only costs time, it is a cache.

## Cache key design

```yaml
- uses: actions/cache@v6.1.0
  with:
    path: ~/.npm
    key: ${{ runner.os }}-npm-${{ hashFiles('**/package-lock.json') }}
    restore-keys: |
      ${{ runner.os }}-npm-
```

A useful key has four parts:

| Part | Example | Why |
|---|---|---|
| OS | `${{ runner.os }}` | Cache contents and compression are not portable across OSes by default. |
| Package manager | `npm`, `pnpm`, `yarn`, `cargo` | Different tools use different layouts. |
| Dependency identity | `hashFiles('**/pnpm-lock.yaml')` | Invalidates when the resolved dependency set changes. |
| Toolchain identity | Node, compiler or image version | A cache built for another runtime can be incompatible. |

Rules:

- Include the lockfile, not `package.json` alone. A range change without a lockfile change should not silently reuse the same tree.
- Use `restore-keys` from most specific to least specific; the first partial match wins and the most recent matching cache is restored.
- A cache key is immutable. To replace content, create a new key; do not expect an overwrite.
- Do not cache `node_modules` as a substitute for installing from the lockfile. It can hide a missing dependency or a lockfile mismatch.
- Do not put secrets, tokens or credentials in the cached path. Anyone who can open a pull request against the base branch can read cache contents.
- `hashFiles` returns an empty string when nothing matches. An empty segment in a key can make unrelated builds share an entry; fail or add a guard instead.

`setup-node` can manage the package-manager cache, but automatic behavior is package-manager dependent. Declare `cache:` explicitly (`npm`, `pnpm`, `yarn`) or use the package manager's setup action. Read the action's current inputs rather than assuming the default.

## Cache scope and trust

| Situation | Can restore | Can write |
|---|---|---|
| Run on a branch | Current branch, its base branch and the default branch | Current branch scope |
| Pull request | PR merge ref, base branch and default branch | PR merge ref only |
| Tag | The tag's own scope, subject to restrictions | Tag scope |
| Low-trust trigger resolving to the default branch (`pull_request_target`, `issue_comment`, `workflow_run`) | Default-branch cache, read-only by default | No, unless `cache-mode` opts in |

- A cache created on a pull request is scoped to the merge ref and is not available to the base branch or sibling pull requests.
- `cache-mode` accepts `read`, `write`, `write-only` and `none`, at workflow or job level. A job-level value overrides the workflow value.
- Declaring `cache-mode: write` or `write-only` on a low-trust trigger overrides the safe default and reintroduces cache poisoning. Prefer a trusted `push` workflow that maintains the cache and `cache-mode: read` on the low-trust job.
- `ACTIONS_CACHE_MODE` is exposed to JavaScript and Docker actions, not to `run` steps or composite `run` steps. Do not build a shell guard on it.
- Cache entries are not signed. A privileged job must not restore a cache written by untrusted code.

## Limits and eviction

At the time of writing, github.com removes cache entries unused for over seven days and applies a default 10 GB repository cap, with rate limits on uploads and downloads. Limits are plan-, repository- and billing-dependent and can be raised. Read the repository's current setting; do not present an old number as a guarantee.

## Artifacts

```yaml
- uses: actions/upload-artifact@v7.0.2
  with:
    name: coverage-${{ matrix.os }}-${{ matrix.node }}
    path: coverage/
    retention-days: 7
    if-no-files-found: error
```

- Give each producer a unique name. A matrix leg that uploads the same name as another leg will fail or overwrite depending on the inputs; do not rely on race order.
- `retention-days` cannot exceed the repository, organization or enterprise limit. Choose a period that covers the review or audit need, not the maximum by habit.
- The upload step reports a digest. The matching download action fails or warns depending on its major and `digest-mismatch` setting; a digest proves integrity, not trustworthiness, so do not ignore a mismatch.
- `if-no-files-found` should be `error` when a missing artifact means the job did not produce what the consumer expects.
- Artifact names are immutable within a run in v4 and later. Use a new name for a new stage, or an explicit overwrite when replacement is intended and safe.
- `upload-artifact` v7 supports direct single-file upload with `archive: false`; the name input is ignored in that mode and the file name becomes the artifact name. Do not use it for a multi-file glob.
- Download by exact name, or download all artifacts and address each by its directory. Set `path` deliberately; the default is the workspace and can overwrite source files.
- Do not upload the whole workspace. Upload the reports, binaries or evidence a consumer needs.

## Artifact handoff

| Producer | Consumer | Check |
|---|---|---|
| Build job | Test or package job | Consumer `needs` the producer; artifact name exact; path is empty before download. |
| Matrix leg | Aggregate job | One artifact per leg; aggregate downloads all and fails if any is missing. |
| Untrusted pull-request run | Privileged workflow | Do not execute; treat as data and review in the security skill. |
| Build job | Release job | Use a registry or artifact store with an immutable digest, not a run artifact. |

## Checklist

- The data is a cache only if a miss can rebuild it correctly.
- The key includes OS, lockfile and toolchain identity.
- Restore keys are ordered and do not cross a trust boundary.
- No secret or authoritative output is cached.
- Artifact names are unique per producer and stable for consumers.
- Retention matches the review or audit need.
- The consumer `needs` the producer and verifies the digest or presence.
- No artifact from an untrusted run is executed by a privileged job.

## Sources

- GitHub, *Dependency caching reference*, living. https://docs.github.com/en/actions/reference/workflows-and-actions/dependency-caching — accessed 2026-12-08.
- GitHub, *Workflow artifacts*, living. https://docs.github.com/en/actions/concepts/workflows-and-actions/workflow-artifacts — accessed 2026-12-08.
- GitHub, *Store and share data with workflow artifacts*, living. https://docs.github.com/en/actions/tutorials/store-and-share-data — accessed 2026-12-08.
- GitHub, *Metadata syntax — outputs and composite actions*, living. https://docs.github.com/en/actions/reference/workflows-and-actions/metadata-syntax — accessed 2026-12-08.
- `actions/upload-artifact` v7.0.2, released 2026-10-07. https://github.com/actions/upload-artifact/releases/tag/v7.0.2 — accessed 2026-12-08.
- `actions/cache` v6.1.0, released 2026-06-26. https://github.com/actions/cache/releases/tag/v6.1.0 — accessed 2026-12-08.
- `actions/setup-node` v7.2.0, released 2026-12-02. https://github.com/actions/setup-node/releases/tag/v7.2.0 — accessed 2026-12-08.
