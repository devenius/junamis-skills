# Evaluation architecture

Three layers, deliberately separated. Only L0 gates a merge.

| Layer | Purpose | Runs in `pnpm check` | Evidence |
|---|---|---|---|
| L0 | Structural validation: schema, frontmatter, links, line limits, four kinds | Yes | Structurally checked by CI (not proof of correctness) |
| L1 | Executable examples: compile, run, config validation in disposable fixtures | No (opt-in) | `observed` with a log artifact |
| L2 | Comparative model experiments: with vs without a skill | No (opt-in, budgeted) | `observed` only, never `verified` |

## L0

`evaluations/<id>/cases.yaml` with the four required kinds and deterministic checks. Validated by `pnpm validate:evaluations` and `pnpm check`. An evaluation is an **authored intent record**, not proof that anything ran.

## Evidence records

A case may carry an optional `evidence` block:

```yaml
evidence:
  status: proposed | observed | verified
  layer: L0 | L1 | L2
  recorded_at: 2026-12-09
  environment: "node 26.14.0, pnpm 12.26.0"
  artifact: runs/2026-12-09/hono-routing.log
  summary: "tsc and unit tests passed; no browser test"
```

Rules enforced by `validateEvaluationEvidence`:
- `observed` and `verified` require a layer, a real date, an environment and an artifact.
- L2 model evidence can only be `observed`; a single small experiment never proves a general claim.
- `proposed` is the default and claims nothing.

Do not write `status: verified` for a model comparison, and do not describe an authored rubric as an executed result.

## L1 executable layer

Manifests live in `scripts/fixtures/evaluations/l1/*.yaml`:

```yaml
skill: code-quality
fixture: scripts/fixtures/evaluations/l1/example-project
commands:
  - node --version
  - test -f README.md
timeout_seconds: 60
requires: [node]
requires_version: ["node>=20.0"]
network: none
expected_exit: 0
```

`pnpm eval:l1` prints the plan; `pnpm eval:l1 -- --run` executes each manifest in a disposable copy of its fixture under the system temp directory, with a sanitized environment, a timeout and a log written outside the repository (default `/tmp/junamis-l1-runs`, or `--out`). `--manifest-dir` selects another manifest directory (used by tests); `--work-dir` selects the disposable-root filesystem (default `$TMPDIR`, must be outside the repository and should allow execution); `--memory-mb`, `--pids`, `--cpu-seconds`, `--disk-mb`, `--inodes` and `--file-size-mb` tune limits; `--allow-empty` accepts a run where every fixture is unavailable. It is never part of `pnpm check` or branch protection.

Safety rules:
- Fixture must live under `scripts/fixtures/evaluations/l1/`.
- Commands may not use `sudo`, `--privileged`, a Docker socket mount, recursive forced deletion of `/`, piping downloads to a shell, production environment names, fork bombs, or paths inside the repository or home directory. The denylist is defense in depth, **not a sandbox**: L1 executes reviewed, repository-owned fixtures only.
- `network` must be `none`, `install-only` or `allowed`; prefer `none`. For non-Docker fixtures the runner creates a network namespace when it can; Docker-using fixtures are recorded as `docker-shared` because the daemon escapes the namespace. Any value other than `none` requires `--allow-network`.
- `timeout_seconds` is capped at 900.
- No production credentials, customer data or destructive operations against real services.

## L2 model experiments

Manifests live in `scripts/fixtures/evaluations/l2/*.yaml`:

```yaml
experiment: observability-deployment-shape
task: "Decide lightweight agent vs distributed stack for a 12-host fleet."
conditions:
  - { name: with-skill, skills: [observability, netdata] }
  - { name: without-skill, skills: [] }
seeds: 3          # legacy meaning: the number of REPETITIONS, not a provider seed
blinding: true
budget_authorized: false
```

`pnpm eval:l2` validates the manifest and prints a repetition-rotated run matrix plus a results template. The manifest key is still `seeds` for compatibility, but no provider seed is sent or assumed. A run is described as *seeded* only if an actual seed value was passed in the request and recorded; even then, provider seed support is often best-effort. It never calls a model: `--execute` exits with an explanation because model execution and budgets belong to the consuming orchestration project. Requirements: at least two conditions, at least three repetitions, blinding, and no claimed budget in a planning manifest.

Record per run: model and version, task, condition, repetition index (the generated template's `seed` field is this index; record a provider seed only if one was actually sent), task completion, technical correctness, security findings, activated skills, tokens in/out, corrective iterations and cost when available. Two judges scoring the same answer are repeated measurements, not independent answer-generation runs. Report `observed on N runs`, never a general pass rate from a small sample.

## Fixtures and hygiene

- Synthetic or public sample projects only; no host mounts beyond the fixture; no Docker socket mount inside a fixture.
- Prefer no network. `network: none` is enforced in a network namespace for non-Docker fixtures when available; Docker-using fixtures are recorded as `docker-shared`, and anything other than `none` needs `--allow-network`.
- Fake secrets, clearly marked.
- Mandatory teardown; leaked containers or volumes are a failure.
- Results are stored outside the repository unless the owner asks for a curated artifact.

## Current L1 fixtures

| Skill | What runs | Requires |
|---|---|---|
| `code-quality` | `node --version`, file presence | Harness self-test |
| `docker-compose` | `docker compose config --quiet` on a three-service stack | Docker with Compose |
| `go-web-api` | `go vet`, `go test`, `go build` on a stdlib-only service | Go |
| `javascript-language` | `node --check` and `node --test` (built-ins only) | Node |
| `python-packaging` | `compileall`, `unittest`, `tomllib` metadata check | Python 3.11+ |
| `rust-tooling` | `cargo build --offline`, `cargo test --offline` | Rust and Cargo |
| `shell-scripting` | `bash -n`, `sh -n`, behavioral bash harness | bash and POSIX sh |
| `shell-scripting` (lint) | `shellcheck -S error` | shellcheck |
| `sqlite-design` | schema, constraint, index-plan and integrity checks | sqlite3 |
| `sqlite-design` (transactions) | inventory commit/rollback, oversell rollback, WAL visibility, FK/CHECK enforcement, integrity | python3, sqlite3 |
| `backend-configuration` | precedence (defaults < file < env < CLI), coercion, aggregated dotted-path errors, secret redaction | python3 |
| `backend-resilience` | bounded retry with backoff, exactly-once side effect, breaker transitions, timeout cancellation | python3, ip |
| `authentication` | tenant-scoped task API: token lifecycle, cross-tenant 404, validation, migration, concurrency | python3, sqlite3, ip |
| `python-packaging` (wheel) | (no manifest) prepared but not wired: needs a PEP 517 backend and `ensurepip`; see `scripts/fixtures/evaluations/l1/python-wheel-install/README.md` | not applicable |
| `technical-documentation` | dependency-free internal Markdown link checker | Node |
| `postgresql` | Docker PostgreSQL: migration rollback, FK/unique enforcement, concurrent uniqueness, index plan, teardown | Docker |
| `redis` | Docker Redis: cache invalidation, bounded TTL, single-flight lock, Query Engine search, teardown | Docker |
| `docker` | container lifecycle: digest-pinned non-root image, read-only run, dropped capabilities, limits, hostile Compose rejection, teardown | Docker |

Wave 1 and Wave 2 evidence (fixture tree hashes, log hashes, proved/not-proved claims and mutation results) is recorded in `scripts/fixtures/evaluations/l1/EVIDENCE.md`.

A manifest may declare `requires: [command, ...]`; it checks that a command exists; `requires_version` (for example `go>=1.22`) additionally checks a minimum version parsed from the command output. The "Requires" column is descriptive where a manifest has no `requires` field. The runner reports a fixture as `unavailable` (not failed) when a required command is missing, so a host without a toolchain does not produce a false failure. Fixtures run sequentially in the disposable copy; with a memory-constrained host do not run several builds concurrently.

## Runner hardening

The opt-in runner applies the following guards. They reduce risk; they do not make L1 a sandbox.

- **Process control:** commands run in their own process group; on timeout the group and all /proc descendants get SIGTERM, then SIGKILL after a grace period. A process that calls `setsid` or double-forks and reparents to PID 1 can still escape; a PID-reuse race remains between reaping and the final group kill. This is containment, not a sandbox.
- **Resource limits:** a userspace monitor samples the process tree every 200 ms and kills it on aggregate RSS, PID-count, CPU-time, disk-bytes or inode overrun; `ulimit -f` caps file size and `ulimit -c 0` disables core dumps. These are aggregate approximations, not cgroup v2 limits (cgroup delegation needs privileges). A fast allocator or fork burst can exceed the limit within one 200 ms window, a process that reparents away can evade accounting, and disk writes outside the disposable root are not counted.
- **Network:** when unprivileged user and network namespaces are available, non-Docker `network: none` fixtures run in a new network namespace (`network_enforced: true`, `network_mode: net-namespace`). Docker fixtures record `docker_access: true`, because the Docker daemon is outside the namespace and can reach the network and host regardless. Their `network_mode` is `docker-shared` when `network: none` is declared, or `declared-open` for `install-only`/`allowed`; a `network: none` Docker fixture therefore also requires `--allow-network`. If a network namespace is unavailable, a `network: none` fixture is reported `unavailable` unless `--allow-network` accepts a documented downgrade. `install-only` and `allowed` fixtures require `--allow-network`.
- **Filesystem:** fixtures are inspected with `lstat`; symlinks, hardlinks, FIFOs, sockets and device files are rejected before copying, and every copied file is `realpath`-verified under the copy root afterwards. The log records a SHA-256 of the fixture tree.
- **Isolation:** private `HOME`, `TMPDIR` and an environment allowlist, with the disposable root on the system temp filesystem. When a mount namespace is available, the root mount is remounted read-only for the fixture while the disposable root stays writable, `/dev/shm` is hidden, and credential-bearing host paths are hidden on a best-effort basis. Separately mounted tmpfs such as `/tmp` may remain writable; a fixture with `CAP_SYS_ADMIN` in its namespace can unmount the hidden paths; the fixture has the same real UID and can signal the runner; `/proc` is visible. The kernel and Docker daemon are shared. This is not a complete sandbox; only reviewed repository fixtures may run.
- **Outputs:** the `--out` directory must be outside the repository, is created `0700`, and logs are opened `O_EXCL` with mode `0600`. Logs are not tamper-evident against a same-UID fixture.
- **Honest results:** a run that executes zero fixtures exits non-zero unless `--allow-empty`; a missing command or unmet `requires_version` is reported `unavailable`, not passed. `requires_version` probes are restricted to an allowlist of known toolchains and resolved before any fixture runs.
- **Denylist:** defense in depth only. Fixture scripts are reviewed as code.
