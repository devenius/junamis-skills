# Container lifecycle and Compose policy (L1-H)

Scope: build a tiny Node HTTP service as a multi-stage image, run it through
Compose with a hardened runtime, verify health and inspect the effective
settings, reject a deliberately hostile Compose model with a static policy
checker, and prove that teardown leaves nothing behind.

Shared scenario: `docker-compose`, `docker-images`, `docker-operations`
(primary catalog skill: `docker`). The single stack exercises image structure,
Compose wiring and runtime limits instead of testing one skill in isolation.

## What the fixture contains

- `server.mjs` / `test/server.test.mjs` - a dependency-free Node HTTP service
  with `GET /health` (200 JSON) and a 404 fallback, covered by `node:test`.
- `Dockerfile` - two stages (`build` runs the tests, `runtime` keeps only the
  service files), `node:22-alpine` pinned by its multi-arch index digest,
  numeric non-root `USER 10001:10001`, exec-form `ENTRYPOINT`, `HEALTHCHECK`.
- `compose.yaml` - no published host ports (`expose` only), `read_only: true`,
  a 16 MB `/tmp` tmpfs, `cap_drop: [ALL]`, `no-new-privileges`, `pids_limit`,
  `mem_limit`, `cpus`, a healthcheck and `stop_grace_period`.
- `policy/validate-compose.mjs` - a static, daemon-free Compose policy checker.
- `policy/hostile-compose.yaml` - never started; contains `privileged: true`,
  `network_mode: host`, `user: root`, a `/:/host` mount and the Docker socket.
- `check.sh` - the executable check that the manifest runs.

## Commands

The manifest runs `sh check.sh` with a 300 s timeout. The script:

1. Requires Docker, a reachable daemon and Compose v2.17+ (`up --wait`).
2. Renders the model with `docker compose config --quiet`.
3. Builds the image with a unique project name (`docker compose -p ... build`).
4. Starts with `docker compose up -d --wait` and confirms `healthy`.
5. Verifies there is no public host port, then probes
   `GET /health` in-container with `docker compose exec -T app node -e "fetch(...)"`.
6. Inspects non-root user, read-only root, `cap_drop: ALL`, no capability adds,
   `no-new-privileges`, memory/pids/CPU limits, non-host network and PID mode.
7. Probes the runtime: uid != 0, root filesystem `EROFS`, bounded `/tmp`
   tmpfs, no Docker socket.
8. Runs the policy checker inside the built image against both Compose files
   and asserts specific rejection reasons.
9. Tears down with `docker compose down -v --remove-orphans --rmi local`
   (also on failure) and asserts no project containers, networks, volumes or
   images remain.

Run through the L1 runner from the repository root:

```bash
PATH=/tmp/opencode/toolchain/node/bin:/tmp/opencode/toolchain/pnpm/bin:$PATH \
  pnpm eval:l1 -- --run --allow-network
```

## Requirements and network

- Docker Engine with the Compose plugin (v2.17+ for `up --wait`).
- `network: install-only`: the first run may pull `node:22-alpine` (pinned by
  digest) when it is absent. After that the fixture is offline-capable, so the
  manifest declares `install-only` rather than `allowed`.

## Deliberate mutation check

The fixture is designed to fail if the hardening is removed. For example,
deleting the `cap_drop` block from `compose.yaml` makes both the `inspect`
assertion and the static policy checker fail; making the policy checker accept
`privileged: true` makes the hostile-file assertion fail.

## Limits (what this does not prove)

- It proves the reviewed fixture behaves as intended on this host; it is not a
  sandbox and does not prove arbitrary Compose files safe.
- The policy checker parses the small YAML subset used here. It is
  fixture-owned policy, not a general Compose linter or a security boundary.
- `--wait` proves the declared healthcheck passed, not full application
  readiness beyond `/health`.
- Exposure is checked from the Docker model and from inside the container;
  host firewall or daemon proxying behaviour is out of scope.
- The Docker daemon is shared in the L1 runner (`docker-shared` network mode),
  so the fixture relies on unique project names, not on network isolation.
- The image digest pin fixes the base content at evaluation time; it does not
  prove the base image is free of vulnerabilities.
