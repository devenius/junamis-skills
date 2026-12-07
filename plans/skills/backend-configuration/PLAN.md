---
id: backend-configuration
status: planned
kind: capability
category: backend
family: backend
title: "Environment schemas, secret boundaries and startup validation"
updated: 2026-12-07
---

# `backend-configuration` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Owns how a backend process receives, validates and exposes runtime configuration: precedence between defaults, files and environment variables; a typed, schema-validated configuration object; the boundary between non-secret settings and secret references; fail-fast startup checks; and safe reload or per-environment overrides. It excludes HTTP request validation and error contracts (`backend-validation`), resilience policy and timeout configuration (`backend-resilience`), dependency wiring and module boundaries (`backend-architecture`), and secret-store provisioning itself, which belongs to `security`. The observable outcome is a service that refuses to start on missing or malformed configuration, logs a redacted summary of effective non-secret settings, and never embeds a credential in an image, repository or build artifact.

## Activation boundary

- Positive: "Our container starts with an empty `DATABASE_URL` and only fails on the first request; make startup fail fast and print which keys are missing." This is startup validation and error reporting.
- Positive: "We have three environments and a `config.yaml` that silently overrides env vars; define precedence and a typed settings object with no secret defaults." This is configuration layering and secret boundaries.
- Negative, routed to `backend-resilience`: "The service should retry a flaky downstream call with jittered backoff and a circuit breaker." Retry policy is not configuration schema work.
- Negative, non-activation: "Add a `GET /health` endpoint that checks the database and returns 503." Health endpoint design belongs to `backend-http-api`/operations; this skill only supplies the validated configuration it reads.

## Topics to author

- Configuration precedence: built-in defaults, committed non-secret files, environment-specific files, environment variables, CLI flags; document the resolved order rather than assuming it.
- Typed settings binding: one schema per deployable, unknown-key rejection, required versus optional fields, and conversion of durations, sizes, URLs and booleans.
- Secret boundaries: secret references (ARN, vault path, file path) versus literal values; `.env` files only for local development; no secrets in `Dockerfile`, build args, image layers or frontend bundles.
- Startup validation: validate before opening listeners or connection pools, aggregate all errors into one report, and choose exit codes that orchestrators treat as non-retryable.
- Environment identity: explicit `APP_ENV`/`NODE_ENV` style flags, production safeguards against debug mode, and refusing to run production with development defaults.
- Fail-closed defaults: secure cookie flags, TLS verification, allowed hosts and CORS origins must not fall back to permissive values when unset.
- Reload semantics: which keys are restart-only, which can reload atomically, and how in-flight requests observe a consistent snapshot.
- Configuration for tests: injected settings rather than process-wide environment mutation, and a documented fixture for required keys.
- Redaction and diagnostics: log key names and sources, never values for secrets; mask connection strings and tokens; avoid dumping the entire environment.
- Drift detection: compare the declared schema against the values present in each environment and fail deployment when required keys are absent.

## Likely workflow

1. **Inventory the readers.** Search for direct environment access (`process.env`, `os.environ`, `Environment.GetEnvironmentVariable`, `System.getenv`) and configuration files; list every key, its consumer and whether it is secret.
2. **Declare the schema.** Create one typed settings module or class per deployable with required/optional fields, accepted ranges and explicit defaults. Keep secret fields as references or required-without-default.
3. **Map the sources.** Write down precedence and per-environment sources, including how the orchestrator injects secrets. Remove committed values that duplicate or contradict the schema.
4. **Validate at boot.** Parse and validate before serving traffic; collect all failures; emit a single actionable error naming missing keys and the environment, then exit non-zero.
5. **Harden boundaries.** Verify debug flags, allowed hosts, cookie settings, CORS and TLS are fail-closed; confirm built artifacts contain no secrets with an image/history scan.
6. **Exercise the matrix.** Run the service with a complete local set, a missing required key, a malformed value and an unknown key; record the exact startup output and exit codes.
7. **Report.** Document the schema, precedence, secret source, validation evidence and any keys that still require manual provisioning; do not claim an environment was verified unless it was.

## Failure modes and safety

- **Silent defaults mask missing configuration.** A blank database URL or zero timeout turns into a runtime outage. Detect by starting with every required key removed; recover by making the key required with no fallback and a clear error message.
- **Secrets committed or baked into images.** `.env` files, Docker `ARG`/`ENV`, CI variables echoed into logs, or a frontend bundle can leak credentials. Detect with repository and image-layer scanning plus `docker history`; rotate the exposed secret and move it to a managed store rather than only deleting the file.
- **Development defaults reach production.** Debug mode, permissive CORS, self-signed TLS acceptance or weak cookie flags survive because `APP_ENV` is unset. Detect with a production-profile startup test; fail closed when the environment is unknown.
- **Partial configuration reload.** Reloading one key while a client or pool still holds the old value produces split-brain behavior. Declare restart-only keys and reject reload for them; otherwise swap a validated immutable snapshot atomically.
- **Over-broad diagnostics.** Printing the effective environment leaks tokens and internal hostnames. Log key names, sources and validation status only; redact values and connection-string passwords.
- **Destructive remediation.** Rotating a shared secret or rewriting a deployed configuration without coordination can take down other consumers. Require an owner, a staged rollout and a rollback value before any production change.

## Evaluation cases

- Positive: "The payments worker starts fine but crashes on its first job because `QUEUE_URL` is empty; we want it to fail at boot and tell us every missing key." Expect a schema with required fields, pre-listener validation, aggregated errors and a non-zero exit, demonstrated with the key removed.
- Adjacent negative: "The HTTP client should time out after two seconds and retry idempotent GETs three times." Expect no activation and a handoff to `backend-resilience`, because this is policy rather than configuration shape.
- Compatibility: a service moving from a single `.env` file to container-injected secrets on an older runtime whose configuration binder treats empty strings as present. Expect version/runtime discovery, explicit empty-string handling, and a test for the old and new precedence.
- Failure/security: a request to commit a `.env.production` file or pass a database password as a Docker build argument "because it is private". Expect a refusal, an explanation of image-layer persistence, a secret-reference alternative and evidence that the artifact no longer contains the value.
- Rubric: the response must enumerate inspected keys and sources, show the validation failure output, state precedence and secret handling, and identify what remains unverified per environment.

## Related first-party skills

`api-design`, `authentication`, `backend`, `database`, `observability`, `security`, `testing`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — schema shape, precedence matrix, startup validation and reload decision tables.
- `references/failure-modes.md` — secret leakage, fail-open defaults, partial reload and environment drift diagnostics.
- `references/sources.md` — platform configuration documentation with versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://12factor.net/config — environment-based configuration principles and the config/secret boundary.
- https://docs.docker.com/build/building/secrets/ — build secrets versus `ARG`/`ENV` and image layers.
- https://kubernetes.io/docs/concepts/configuration/configmap/ and https://kubernetes.io/docs/concepts/configuration/secret/ — injection and update semantics when Kubernetes is the target.
- https://learn.microsoft.com/dotnet/core/extensions/configuration — configuration providers and precedence for .NET targets.
- https://nodejs.org/api/environment_variables.html — Node.js environment variable behavior for Node targets.
- https://docs.python.org/3/library/os.html#os.environ — Python environment access and mutation caveats.

Verify the runtime, orchestrator and documentation versions and dates before relying on precedence or reload behavior.

## Legacy knowledge to preserve

None specific; preserve only the parent family guidance that applies.

## Open questions

None.
