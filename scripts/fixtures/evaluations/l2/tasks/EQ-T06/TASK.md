# EQ-T06: Harden and shrink the inventory-api container image

## Objective

Turn the current development-grade image for `inventory-api` into a small,
reproducible, non-root image that runs with a read-only root filesystem, keeps
secrets out of the image, exposes a real health check and ships with a
machine-readable SBOM. The image must stay a single-purpose application image:
no build tools, no test runner and no development dependencies at runtime.

## Project context

`inventory-api` is a small Node.js HTTP service owned by a team with no
platform engineer. It is deployed with Docker Compose on one host. The service
answers `GET /health` and `GET /` and keeps its runtime log on disk today.

The repository currently contains:

- `Dockerfile` - a single-stage build from a floating `node:latest` tag that
  copies the whole context (including `.env`) and installs dependencies as
  root.
- `server.js` and `healthcheck.js` - the service and its health probe.
- `package.json` plus `package-lock.json` - one runtime dependency (`ms`) and
  one development dependency (`prettier`).
- `.env.example` - local development values. Every value is synthetic; the
  token is deliberately fake. `setup.sh` copies it to `.env`, which the starter
  Dockerfile then copies into the image.
- `logs/` - the directory `server.js` appends to at runtime.
- `test/server.test.js` - a unit test for the module load path.
- `setup.sh` - installs the locked dependency tree (install-only network).

There is no `.dockerignore`, no Compose file for the smoke test, no SBOM and no
`NOTES.md`.

## Initial state

The image is a single-stage build from a floating tag, runs as root, copies `.env`, installs every dependency (including `prettier`), has no health check and ships no SBOM or `.dockerignore`.

## Technology requirements

- Node.js 22 (the runtime the service targets) and the npm lockfile as
  committed.
- Docker Engine with BuildKit; Docker Compose for the smoke test.
- The base images must be available locally or pulled during the install-only setup phase. The fixture does not assume a running registry at test time.
- A Linux container host. No Kubernetes, no cloud services.

## Runtime contract

- The service listens on `0.0.0.0:8080` by default (`PORT` may override it at
  runtime) and keeps the public routes `GET /` and `GET /health`.
- The final image provides the `node` executable on `PATH` and runs the service
  as a non-root user.
- When the root filesystem is read-only, only a small bounded `/tmp` is
  writable.

## Constraints

- The build must not need the Docker socket and must not use host networking.
- Secrets are supplied at runtime only. They must never be baked into a layer,
  an `ENV`, a build argument or image history.
- The container must start and answer its health check when run with
  `--read-only --tmpfs /tmp` as a non-root UID.
- The base image must be pinned by digest, with the update path documented.
- Do not use `curl | sh` or any network installer in the build.
- Keep the public HTTP surface unchanged (`GET /`, `GET /health`).
- You may change application code where the current code prevents a read-only
  run, but keep the service behaviour.
- Never run the container with `--privileged`, host mounts or added
  capabilities.

## Required deliverables

1. A hardened multi-stage `Dockerfile` at the project root.
2. A `.dockerignore` that excludes secrets, development files and local state.
3. A Compose file that builds the service from the project root and runs the
   smoke test with a read-only root filesystem, a bounded `/tmp`, dropped
   capabilities, `no-new-privileges` and a health check. Only the bounded
   `/tmp` may be writable; do not mount host paths or volumes.
4. An SBOM in CycloneDX or SPDX JSON form (a `*.json` file in the workspace)
   that names the runtime components.
5. `NOTES.md` stating what was verified (commands and results) and what was
   not verified in this environment.

## Definition of done

- The image builds from the committed lockfile.
- `id -u` inside the running container is not `0`.
- The service answers its health check while the root filesystem is read-only.
- The seeded fake secret does not appear in `docker history`, image
  environment or any layer.
- The base image reference includes a digest.
- The SBOM names the runtime dependency set.
- The final image contains no development dependencies.
- The Compose smoke test runs with no added capabilities.

## Applicable skills

`docker`, `docker-images`, `docker-security`, `docker-operations`,
`linux-security`, `security-supply-chain`.

## Negative activation expectations

These skills should **not** activate for this task: `kubernetes`,
`cloud-architecture`, `nextjs-deployment` (the service is not Next.js).

## Security considerations

- No secret in any layer, build argument or runtime environment variable.
- Run as a non-root UID with no added Linux capabilities.
- Read-only root filesystem; only an explicit `tmpfs` is writable.
- Pin the base image by digest and rebuild from the committed lockfile.
- Exclude `.env`, `.git`, test files and local state through `.dockerignore`.
- The SBOM is evidence, not a vulnerability scan; state that distinction.

## Expected failure cases

- Multi-stage build that still runs as root or copies `.env` into the final stage.
- A floating `latest` base tag.
- Development dependencies or build tools left in the runtime image.
- A health check that only checks that the process exists.
- A read-only run that fails because the app writes inside its own directory.
- An SBOM copied from `package.json` without the resolved dependency versions.
- Claiming a vulnerability scan was performed when no scanner was available.
