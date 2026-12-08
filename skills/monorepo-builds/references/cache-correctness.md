# Cache keys, remote cache and correctness

## When to load this reference

Load this when a cache hit serves stale or wrong output, when designing inputs and outputs, when enabling or reviewing a remote cache, when a runner or config upgrade may invalidate entries, or when you must explain why a green pipeline did not run the build.

## The correctness premise

A task cache is sound only if the task is deterministic with respect to the declared inputs: the same key must always produce the same output. If a task reads an undeclared file, an unlisted environment variable, the network, the clock, a random value or a mutable external service, the key no longer describes the result.

Caching is therefore a correctness decision before it is a performance decision.

## What belongs in the key

| Input class | Examples | Failure if omitted |
|---|---|---|
| Source files | Package sources, generated sources, shared config | Old output restored after a source change |
| Task definition | Command, arguments, env list, outputs, cacheability | Behavior change reuses the old result |
| Dependency resolution | Lockfile entry for the package, package manifest | New dependency version not built |
| Environment values | Values that alter the output | Build for another environment reused |
| Toolchain | Runner, plugin, compiler, Node or language runtime | Different compiler output under one key |
| Platform | OS, architecture, libc when the artifact is native | Incompatible binary restored |
| Runtime flags | Cache-affecting flags and arbitrary arguments | Two different invocations share one entry |

Runners differ in which classes are automatic. Turborepo includes the resolved task definition, relevant lockfile changes, root dependencies, `globalDependencies`, `globalEnv` and behavior-changing flags in its global or task hash. Nx includes project sources, dependency sources, workspace configuration, external dependency versions, runtime values and command-line arguments. Bazel derives keys from declared action inputs and the action command. Make has no content key at all.

## Environment variables

Two categories matter:

- **Hashed values** change the cache key. Use the runner's `env`/`globalEnv` equivalent when the value changes the output.
- **Passed-through values** are available to the process but do not change the key. Use them for credentials, sockets and other values that must not invalidate every task.

A secret passed through is not automatically safe: it may appear in logs or child process environments. A build flag passed through but not hashed is a stale-cache bug. Decide which category each variable belongs to and record the reason.

## Outputs and restore behavior

- A cache entry restores only declared outputs plus logs. Anything undeclared is absent after a hit.
- A task that writes outside the package or repository may be refused or restored inconsistently.
- An output glob that is too broad restores generated caches, editor state or secrets into the workspace.
- An output glob that is too narrow produces a partial artifact and a later failure that looks unrelated.

Compare a forced cold run with a warm run at the file-tree level after any output change. A checksum of the build directory is stronger evidence than a successful exit code.

## Remote cache trust model

A remote cache is a shared artifact store keyed by task hashes. Treat it as executable content.

| Boundary | Rule |
|---|---|
| Trusted branch writes | Only trusted refs may populate a namespace read by release or production jobs |
| Untrusted pull requests | Read-only access, an isolated namespace, or no remote cache; never write to a namespace a privileged job reads |
| Fork code | Do not let fork-authored tasks choose the cache key or upload outputs into a trusted scope |
| Credentials | Scope tokens to read or write and to the repository; keep them out of logs and task arguments |
| Signatures | Use the provider's integrity signature if available; understand that it detects corruption or tampering in transit, not a malicious producer |
| Retention | Keep enough history for rollback and investigation; know who can delete entries |

A cache hit from a branch that could execute arbitrary code is not automatically safe. The key proves input equivalence only if the producer was trustworthy.

## Cache poisoning

Cache poisoning means an attacker or a bug causes a trusted job to restore output that does not correspond to the trusted source.

Signals:

- A release job restores an artifact it never built, with a hash that does not match a trusted run.
- A pull request can write to the namespace used by the default branch or release.
- A task reads an environment variable or file an attacker can set without it entering the key.
- A cache entry contains files outside the declared outputs.

Response:

1. Stop the affected jobs and preserve logs and hashes.
2. Invalidate the namespace or rotate its credentials; do not merely delete one entry if write access is still shared.
3. Rebuild the trusted ref from a clean checkout and compare.
4. Audit recent cache writes and any artifact promoted from them.
5. Separate read and write scopes and re-enable caching only after the trust boundary is fixed.

Do not "clear the cache" and continue without understanding how the write happened.

## Stale-cache false greens

A false green is a passing job that did not perform the check it claims.

| Cause | Example | Correction |
|---|---|---|
| Missing input | Build reads a generated file not in `inputs` | Declare the file or make generation an explicit dependency |
| Unhashed environment | `NODE_ENV` changes output but is only passed through | Add it to the hashed env list |
| Unhashed tool version | Plugin upgrade changes output under the same key | Include the version or bump the cache namespace |
| Test not selected | Affected selection omitted the consumer | Fix reverse-dependency selection and inputs |
| Test restored, not run | Test task cached and replayed | Require execution evidence for the release gate or keep the gate uncached |
| Wrong base | Empty affected set due to a bad comparison | Use the merge base or last successful commit and record refs |

For release candidates, run at least one cold build in the target environment. A release assembled entirely from cache has not exercised the toolchain there.

## Invalidation strategy

| Change | Action |
|---|---|
| Source or dependency change | Normal key change; no manual action |
| Input, output or env declaration change | Force a cold run; expect a new key |
| Runner, plugin or compiler upgrade | Treat as a cache-boundary change; bump the namespace if the runner does not include the version |
| Remote cache endpoint or credential change | Verify read/write scope before trusting hits |
| Suspected poisoning | Invalidate the namespace, rotate credentials, rebuild from a clean ref |
| Routine cleanup | Delete by age or size policy, not by guesswork |

A namespace bump is the safe broad invalidation. It costs one cold run and avoids selectively deleting entries that may share a defect.

## Verification checklist

1. Record the runner version and resolved task definition.
2. Change one declared input: the task must miss.
3. Change one undeclared input: the task should miss; if it does not, the key is unsound.
4. Run cold, then warm: outputs and logs must match.
5. Confirm remote-cache read and write scope for trusted and untrusted jobs.
6. Confirm the release gate records execution, not only restoration.
7. Confirm no secret appears in a key, log, artifact name or diagnostic.

## Sources

- Turborepo, *Caching* (last updated 2026-12-07, accessed 2026-12-08): https://turborepo.com/docs/crafting-your-repository/caching — global and task hash inputs, outputs, logs, determinism, `--force`, `--dry`, `--summarize`.
- Turborepo, *Configuring turbo.json* (accessed 2026-12-08): https://turborepo.com/docs/reference/configuration — `globalDependencies`, `globalEnv`, `globalPassThroughEnv`, `env`, `passThroughEnv`, `envMode`, `remoteCache.signature`, `cacheMaxAge`, `cacheMaxSize`.
- Nx, *Cache Task Results* (accessed 2026-12-08): https://nx.dev/features/cache-task-results — hash contents, cache entry contents, side-effect-free requirement.
- Nx, *Project Configuration* (accessed 2026-12-08): https://nx.dev/reference/project-configuration — inputs, outputs and cache settings.
- Bazel, *Build programs with Bazel* (accessed 2026-12-08): https://bazel.build/run/build — declared inputs, hermetic sandboxing and correct incremental rebuilds.
- SLSA, *Specification v1.2* (accessed 2026-12-08): https://slsa.dev/spec/v1.2/ — provenance and artifact integrity vocabulary.

Signature behavior, hash inputs and future flags change by runner version. Confirm the installed release before relying on a specific setting.
