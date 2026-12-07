# Semantic-version decisions

Use this reference when the bump is ambiguous, a public contract changed, or the project uses a versioning convention that needs interpretation. The project's own policy wins when it is explicit and consistent; record the departure.

## 1. The three-part contract

For a project that follows Semantic Versioning 2.0.0, version `MAJOR.MINOR.PATCH` communicates:

| Part | Increment when | Compatibility promise |
|---|---|---|
| MAJOR | A backward-incompatible public change | Existing consumers must migrate. |
| MINOR | A backward-compatible capability is added | Existing consumers keep working. |
| PATCH | A backward-compatible fix or internal change | Existing consumers keep working; no new capability promised. |

Precedence is `major`, then `minor`, then `patch`. A pre-release such as `1.2.0-rc.1` has lower precedence than `1.2.0`. Build metadata such as `1.2.0+build.5` does not affect precedence and must not be used to distinguish two releases with the same core version.

## 2. What counts as public

Define the public contract before classifying. It commonly includes:

- exported functions, classes, types, endpoints and their signatures;
- CLI commands, flags, exit codes and output formats that scripts parse;
- configuration keys, environment variables and defaults;
- database schema, migrations and data formats shared with other services;
- wire protocols, event schemas, file formats and plugin APIs;
- supported runtime, platform and peer-dependency ranges;
- documented behavior that users or integrations rely on.

Internal modules, private packages, undocumented helpers and test fixtures are usually not public. When uncertain, ask whether an external consumer could reasonably depend on it. If yes, treat it as public.

## 3. Breaking changes

A change is breaking when an existing consumer must change something to keep working. Common forms:

- removing or renaming an export, endpoint, flag, config key or field;
- changing a type, required parameter, default or return shape;
- tightening validation so previously accepted input is rejected;
- changing authentication, authorization or error semantics;
- changing a data format or schema in a way old readers cannot handle;
- dropping support for a runtime, platform or peer-dependency version;
- changing behavior that the documentation promises, even if the signature is unchanged;
- changing sorting, pagination, time-zone, rounding or encoding semantics;
- making a previously optional dependency required.

A bug fix that changes observable behavior can still be breaking. Correctness does not remove the compatibility obligation; it may justify a major release with a migration note.

## 4. Commit classification

Conventional Commits is a useful input, not a substitute for reading the change.

| Commit signal | Candidate bump | Check |
|---|---|---|
| `!` after type or scope, or `BREAKING CHANGE:` footer | Major | Confirm the break is public and describe the migration. |
| `feat:` | Minor | Confirm it is additive and documented. |
| `fix:` or `perf:` | Patch | Confirm no public contract changed. |
| `docs:`, `test:`, `ci:`, `chore:`, `refactor:` | Patch or no release | Follow project policy; a refactor can still break a public behavior. |
| Non-conventional subject | Read the diff and body | Classify by impact; name the uncertain commits in the record. |
| Revert of a released change | Depends on the revert | A revert of a feature is often a patch if the feature was already released, but consumers may depend on it; assess. |
| Dependency major upgrade | Often major | Judge the project's public contract, not the dependency's version. |

If the range contains a breaking change and any other work, the highest applicable bump wins. Do not hide a break in a patch release to avoid a major number.

## 5. `0.y.z` and pre-1.0 projects

Semantic Versioning gives initial-development projects latitude: anything may change at any time, and the public API is not considered stable. That does not mean "no compatibility thinking".

Record the project's policy explicitly:

- If `0.y` is treated as a major line, a breaking change bumps `y`.
- If the project treats every `0.y.z` as potentially breaking, say so and still document migrations.
- Once a project declares 1.0.0, apply the normal rules unless the policy says otherwise.

Do not infer stability from a version number alone; check the project's compatibility statement.

## 6. Pre-release and build metadata

- Use a pre-release identifier for a candidate that is not yet the final release: `2.0.0-rc.1`, `2.0.0-beta.2`.
- Increment the pre-release identifier for each candidate; do not reuse `rc.1` for different content.
- A pre-release has lower precedence than the corresponding release, so `2.0.0-rc.1 < 2.0.0`.
- Build metadata is ignored for precedence. It can record a build or commit, but it cannot make two otherwise equal versions orderable.
- Do not publish a pre-release to a channel that consumers treat as stable unless the project explicitly intends it.
- If the project uses calendar versioning or another scheme, follow it and state the compatibility rule in the record.

## 7. Compatibility assessment

Walk each dimension and record `compatible`, `breaking` or `unknown`:

| Dimension | Questions |
|---|---|
| Source API | Are exports, signatures, types and generics still usable without edits? |
| Runtime behavior | Are defaults, errors, ordering, timing or output formats unchanged? |
| CLI | Do commands, flags, exit codes and machine-readable output still parse? |
| Configuration | Are existing keys and environment variables still accepted with the same meaning? |
| Data and schema | Can old and new code read the same data during the rollout? Is a migration reversible? |
| Wire and events | Can old and new producers and consumers interoperate during a mixed-version window? |
| Dependencies | Did a peer range, runtime floor or bundled dependency change? |
| Platform | Did supported OS, architecture, browser or runtime versions change? |

`Unknown` is a valid result. It blocks a claim of compatibility and must be resolved or explicitly accepted.

## 8. Monorepos and multiple packages

- Version the unit that is published or deployed, not necessarily the whole repository.
- Record which packages changed and which version each receives.
- Use the project's tag convention (`package-a@1.2.3` versus `v1.2.3`) and check that the tag does not collide.
- A shared internal dependency bump can force dependent package releases; map the dependency graph before choosing versions.
- Do not bump every package just because one changed, unless the project uses a fixed-version policy.

## 9. Ambiguity protocol

When the bump is unclear:

1. Identify the public contract item that changed.
2. Name the consumer who would break and the change they must make.
3. If a consumer must change code, config or data, prefer major.
4. If no consumer must change and a capability was added, prefer minor.
5. If no consumer must change and no capability was added, prefer patch.
6. Record the assumption and ask the owner when the answer changes the release number materially.

Never choose a version by habit, by the number of commits, or by what the last release happened to use.
