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

`pnpm eval:l1` prints the plan; `pnpm eval:l1 -- --run` executes each manifest in a disposable copy of its fixture under the user cache, with a sanitized environment, a timeout and a log written outside the repository (default `/tmp/junamis-l1-runs`, or `--out`). `--manifest-dir` selects another manifest directory (used by tests); `--memory-mb`, `--pids`, `--cpu-seconds`, `--disk-mb`, `--inodes` and `--file-size-mb` tune limits; `--allow-empty` accepts a run where every fixture is unavailable. It is never part of `pnpm check` or branch protection.

Safety rules:
- Fixture must live under `scripts/fixtures/evaluations/l1/`.
- Commands may not use `sudo`, `--privileged`, the Docker socket, recursive forced deletion of `/`, piping downloads to a shell, production environment names, fork bombs, or paths inside the repository or home directory. The denylist is defense in depth, **not a sandbox**: L1 executes reviewed, repository-owned fixtures only.
- `network` must be `none`, `install-only` or `allowed`; prefer `none`. The runner does not create a network namespace: `none` is a fixture contract, and any other value requires `--allow-network`.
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

- Synthetic or public sample projects only; no host mounts beyond the fixture; no Docker socket.
- Prefer no network. The runner does not isolate the network; `network: none` is a fixture contract and anything else needs `--allow-network`.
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
| `technical-documentation` | dependency-free internal Markdown link checker | Node |

A manifest may declare `requires: [command, ...]`; it checks that a command exists; `requires_version` (for example `go>=1.22`) additionally checks a minimum version parsed from the command output. The "Requires" column is descriptive where a manifest has no `requires` field. The runner reports a fixture as `unavailable` (not failed) when a required command is missing, so a host without a toolchain does not produce a false failure. Fixtures run sequentially in the disposable copy; with a memory-constrained host do not run several builds concurrently.

## Runner hardening

The opt-in runner applies the following guards. They reduce risk; they do not make L1 a sandbox.

- **Process control:** commands run in their own process group; on timeout the group and all /proc descendants get SIGTERM, then SIGKILL after a grace period. A process that calls `setsid` or double-forks and reparents to PID 1 can still escape; this is containment, not a sandbox.
- **Resource limits:** a userspace monitor samples the process tree every 200 ms and kills it on aggregate RSS, PID-count, CPU-time, disk-bytes or inode overrun; `ulimit -f` caps file size. These are aggregate approximations, not cgroup v2 limits (cgroup delegation needs privileges), and a process that reparents away from the tree can evade accounting.
- **Network:** when unprivileged user and network namespaces are available, `network: none` runs in a new network namespace (`network_enforced: true`, `network_mode: net-namespace`). Otherwise the log records `network_enforced: false` and `network_mode: documentation-only`; the runner never claims isolation it did not create. `install-only` and `allowed` fixtures require `--allow-network`.
- **Filesystem:** fixtures are inspected with `lstat`; symlinks, hardlinks, FIFOs, sockets and device files are rejected before copying, and every copied file is `realpath`-verified under the copy root afterwards. The log records a SHA-256 of the fixture tree.
- **Isolation:** private `HOME`, `TMPDIR` and an environment allowlist, with the disposable root on the system temp filesystem so the host overlay can be remounted read-only without freezing the work copy. In the same mount namespace, credential-bearing host home directories (`.ssh`, `.aws`, `.gnupg`, `.config`, `.netrc`) are hidden behind an empty bind mount. When a mount namespace is available, the host filesystem is remounted read-only for the fixture while the disposable root stays writable. The host remains readable, the Docker socket and kernel are shared, and this is not a complete sandbox; only reviewed repository fixtures may run.
- **Outputs:** the `--out` directory must be outside the repository, is created `0700`, and logs are `0600`.
- **Honest results:** a run that executes zero fixtures exits non-zero unless `--allow-empty`; a missing command or unmet `requires_version` is reported `unavailable`, not passed.
- **Denylist:** defense in depth only. Fixture scripts are reviewed as code.
