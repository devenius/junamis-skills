# Support matrix

The matrix is the core artifact. It separates what the project declares, what it resolves, what is installed, what support policy says and how confident the conclusion is.

## Matrix fields

| Field | Meaning |
|---|---|
| Component | Runtime, framework, package manager, database, base image, operating system or build tool |
| Scope | Whole project, workspace package or deploy target |
| Declared constraint | The raw requirement from a manifest or tool-version file, quoted |
| Resolved version | The exact version in the lockfile or resolved graph |
| Installed version | The version observed on the current machine, with the command |
| CI version | The version used by the pipeline, with the workflow reference |
| Supported range | The vendor's or community's supported versions for this platform and date |
| Status | `supported`, `supported-with-warning`, `deprecated`, `security-only`, `end-of-life`, `unsupported` or `unknown` |
| End-of-life date | The policy date, if published; `not published` otherwise |
| Source | Official support policy, release schedule, changelog or advisory, with title and URL |
| Checked | The date the source was read |
| Confidence | `verified`, `inferred` or `unknown` |
| Notes | Platform, architecture, distribution, licensing or exception details |

Keep one row per component and platform combination. A runtime supported on Linux but not on the project's Alpine base image needs two rows, or one row with the exception stated.

## Reading declarations

| Ecosystem | Declaration | What it constrains |
|---|---|---|
| JavaScript / TypeScript | `engines.node`, `engines.<manager>`, `packageManager` | Runtime and package-manager versions; `packageManager` may include a hash |
| Python | `requires-python`, `python_requires`, tool-version files | Interpreter range; a lower bound is not a supported upper bound |
| Go | `go` directive, `toolchain` | Language version and preferred toolchain; the directive is a minimum, not a maximum |
| Rust | `rust-version`, `edition` | Minimum supported Rust version and language edition |
| Java / Kotlin | `maven.compiler.release`, `sourceCompatibility`, Gradle toolchain, wrapper version | Bytecode target, language level and build-tool version |
| .NET | target framework moniker, `global.json` SDK and roll-forward | Runtime family and SDK selection policy |
| Ruby | `required_ruby_version`, `.ruby-version` | Interpreter range and local default |
| PHP | `require.php`, `config.platform.php` | Runtime range and the platform simulated during dependency resolution |
| Elixir | `elixir:` requirement, `.tool-versions` | Language and Erlang/OTP pairing |
| Dart / Flutter | `environment.sdk`, Flutter constraint | SDK range and framework channel |
| Containers | base image tag or digest | Operating system, architecture and bundled runtime |

Read the declaration in context. A manifest may declare a minimum for library consumers while CI tests only one version. A tool-version file often selects a local default, not the supported range.

## Version range semantics

- `^1.2.3` allows compatible changes within major 1; `^0.2.3` is narrower because major 0 has no stable compatibility promise.
- `~1.2.3` allows patch changes within minor 1.2.
- `>=1.2 <2` is an explicit range; do not rewrite it as `^1.2`.
- `||` combines alternatives; each branch must be evaluated.
- Prerelease versions usually require an explicit prerelease comparator and are excluded from ordinary ranges.
- Python specifiers use comma for intersection (`>=3.10,<3.13`) and `~=` for compatible release.
- Go's `go` directive is a minimum language version; the `toolchain` line can select a newer toolchain.
- Rust's `rust-version` is a minimum; edition is a separate language compatibility boundary.
- An exact pin in a lockfile does not widen or narrow the declared range; it records one resolution.

Record the raw string before interpreting it. If the project uses a private registry or a patched distribution, its version may not map directly to the upstream support policy.

## Status labels

| Label | Use when |
|---|---|
| `supported` | The version is inside the vendor's supported range for this platform and date, with a source |
| `supported-with-warning` | Supported, but a deprecation, security-only phase or platform caveat applies |
| `deprecated` | The vendor discourages use and has announced removal, but support may still exist |
| `security-only` | Fixes are limited to security issues; feature support has ended |
| `end-of-life` | The vendor has ended support; no new fixes are promised |
| `unsupported` | The version is outside the supported range, or the platform combination is not supported |
| `unknown` | No reliable source, no access, or the policy is ambiguous |

Do not collapse `deprecated`, `security-only` and `end-of-life` into one "bad" label. They imply different risk and different urgency. A deprecated API inside a supported runtime is not the same as an end-of-life runtime.

## Reading a support policy

1. Identify the support owner: vendor, foundation, distribution or community fork.
2. Find the policy page, not a release announcement. Record its title and URL.
3. Note the supported lines, the security-only window, the end-of-life date and the platform exceptions.
4. Check whether the project's distribution or base image changes the policy. A vendor-supported runtime inside an unsupported base image is still an operational risk.
5. Record the date checked. Support pages change without versioned URLs.
6. Prefer a primary policy over an aggregator. If an aggregator such as `endoflife.date` is used to find the policy, cite the vendor for the date.
7. When the vendor publishes no date, write `not published` and classify as `unknown` rather than guessing from release cadence.

## Conflicts

| Conflict | Resolution |
|---|---|
| Declared minimum differs from CI | Report both; the declared minimum is the compatibility promise, CI is the tested baseline |
| Lockfile resolves a version outside the declared range | Treat as a dependency or lockfile defect; do not silently choose one |
| Installed version differs from lockfile | Environment finding; record the command and the expected version |
| Local tool-version file differs from CI | Report the drift; decide which governs the task, usually CI for delivery and the file for local work |
| Two package managers or lockfiles | Name both, identify the governing one and report the extra as a risk; do not delete |
| Vendor and community support disagree | Record both; state which one the project relies on |
| Documentation claims a version the manifest does not | Prefer the manifest; report the documentation drift |

## Report template

```markdown
# Compatibility assessment: <project or component>

Checked: <YYYY-MM-DD>
Decision: <component> from <current> to <target> | support status today

## Matrix
| Component | Scope | Declared | Resolved | Installed | CI | Supported | Status | EOL | Source | Checked | Confidence |
|---|---|---|---|---|---|---|---|---|---|---|---|

## Environment
| Check | Result | Evidence |
|---|---|---|

## Deprecations and breaking changes
| Change | Applies to | Evidence | Action |
|---|---|---|---|

## Migration evidence
- Prerequisites:
- Test coverage and gaps:
- Data and schema:
- Rollout and rollback:
- Observability:

## Verdict
<viable | viable-with-conditions | not-viable | unknown>

## Open questions
| Question | Owner | What would resolve it |
|---|---|---|
```

Keep the source column short in the table and put full citations below it. Do not paste long vendor pages into the report.

## Common traps

- Reporting the latest release as the supported version.
- Treating a minimum declaration as a maximum.
- Using a local version as the project baseline.
- Missing the operating system, architecture or base-image constraint.
- Ignoring a second lockfile or package manager.
- Reading a deprecation notice as a removal notice.
- Using an end-of-life date as a claim that the software is broken.
- Assuming a community fork inherits the vendor's support window.
- Citing a search snippet instead of the policy page.
- Omitting the check date so the matrix cannot be trusted later.
