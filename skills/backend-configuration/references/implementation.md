# Configuration implementation guide

## When to load this reference

Load when you are writing the settings schema, documenting precedence, implementing boot-time validation, wiring secret references, choosing fail-closed defaults, or designing reload and test injection.

## 1. Inventory every reader

```bash
# Direct environment access
rg -n "process\\.env|os\\.environ|getenv|Environment\\.GetEnvironmentVariable|System\\.getenv|Deno\\.env|Bun\\.env" . --glob '!node_modules'

# Configuration files and loaders
rg -n "dotenv|\\.env|config\\.(yaml|yml|json|toml)|ConfigurationBuilder|appsettings|Settings\\(" . --glob '!node_modules'

# Build and deployment sources
rg -n "ARG |ENV |--build-arg|secret|DATABASE_URL|API_KEY|TOKEN" Dockerfile* docker-compose* .github deploy k8s 2>/dev/null
```

For each key record: name, consumer, type, required, default, secret, environments, source and owner. A key read in two places with two defaults is a latent drift bug.

## 2. Schema shape

One schema per deployable, validated as a unit:

| Field | Type | Required | Secret | Rule |
|---|---|---|---|---|
| `APP_ENV` | enum | Yes | No | One of local, test, staging, production; unknown fails |
| `PORT` | integer | No | No | 1–65535; default 3000; reject 0 unless documented |
| `DATABASE_URL` | URL | Yes | Yes | Parse scheme and host; no default; empty means missing |
| `DB_POOL_MAX` | integer | No | No | 1–100; must be below the database safe limit |
| `LOG_LEVEL` | enum | No | No | debug, info, warn, error; production default info |
| `CORS_ORIGINS` | list of origins | No | No | Explicit origins; empty means deny, not allow all |
| `SESSION_COOKIE_SECURE` | boolean | No | No | Must be true in production; no permissive fallback |
| `QUEUE_URL` | URL or secret reference | Yes for workers | Yes | Empty means missing; resolve reference at boot |
| `FEATURE_X_ENABLED` | boolean | No | No | Explicit true/false literals only |

Schema rules:

- Reject unknown keys by default. If a shared environment contains unrelated keys, use a documented prefix and ignore only outside it.
- Do not give a default to a value whose wrong default causes data loss, a security gap or a wrong environment. Make it required.
- Keep secret fields as `secretRef` or required-without-default. A literal secret default is a leak.
- Validate cross-field constraints after individual types: `production` requires secure cookies, TLS verification and a non-empty CORS allowlist unless explicitly public.
- Use a machine-readable schema where possible, such as JSON Schema, and generate types from it. Keep the runtime validator and the documented schema in sync.

## 3. Precedence

A typical resolved order, highest last:

```text
1. built-in defaults              (code, non-secret)
2. base file                      config/base.yaml
3. environment file               config/<env>.yaml
4. environment variables          injected by the platform
5. CLI flags                      one-off operational override
```

Document the actual order. Precedence test: set the same key at two layers with distinct safe values and assert which wins. Do not rely on documentation alone.

## 4. Startup validation

Sequence:

1. Load raw sources.
2. Normalize (trim, treat empty as absent unless allowed).
3. Parse types and apply defaults.
4. Validate fields and cross-field rules.
5. Aggregate all errors.
6. On failure, print one report naming key, source, reason and environment; exit non-zero.
7. On success, freeze an immutable settings snapshot and pass it to consumers.
8. Only then open listeners, pools and workers.

Example report shape:

```text
Configuration invalid for APP_ENV=production
  DATABASE_URL        missing    (required; checked env, config/production.yaml)
  DB_POOL_MAX         invalid    "twenty" is not an integer
  CORS_ORIGINS        invalid    empty is not allowed in production
Refusing to start. Fix the keys above and redeploy.
```

Rules:

- Never print values for secret keys. Print the key name, source and a reason.
- Use one exit code for invalid configuration and document it as non-retryable.
- If a secret store is temporarily unreachable, distinguish that from invalid configuration; retry with a bound and fail with a different, actionable message.
- Do not start a health endpoint that reports healthy while validation is incomplete.

## 5. Secret references and injection

| Mechanism | Use | Avoid |
|---|---|---|
| Orchestrator secret object mounted as a file | Runtime secret; application reads a path | Committing the manifest with a literal value |
| Secret manager reference resolved by workload identity | Cloud-native runtime | Long-lived static credentials in the image |
| BuildKit secret mount | Build-time token, not persisted in layers | `ARG` or `ENV` for the token |
| CI secret variable | Pipeline authentication | Echoing it into logs or baking it into an artifact |
| Local `.env` file | Developer machine only, git-ignored | Shipping it in the image or using it in production |

Checklist:

- [ ] Secret values exist only in the secret store or the runtime environment, never in Git.
- [ ] Dockerfile uses a secret mount for build-time needs and no secret `ARG`/`ENV`.
- [ ] `.dockerignore` excludes `.env*`, keys and credentials.
- [ ] Image history and layers were scanned for known secret values.
- [ ] Client bundles contain no server secret; public prefixes are treated as public.
- [ ] The workload identity can read only its own secrets.
- [ ] Rotation has an owner, a staged rollout and a rollback value.

## 6. Fail-closed defaults

| Setting | Safe default | Unsafe fallback to reject |
|---|---|---|
| Environment identity | Required; unknown fails | Treating unset as development |
| Debug mode | Off | On when `APP_ENV` is unset |
| CORS origins | Empty means deny | `*` with credentials |
| Cookie secure / HttpOnly / SameSite | Secure and strict in production | Disabled for local convenience |
| TLS verification | On | Off to make a self-signed dependency work |
| Allowed hosts | Explicit list | Accept any host |
| Admin or test endpoints | Disabled | Enabled by default |
| Database SSL mode | Verify | `disable` or `no-verify` silently |

A production-profile startup test is the cheapest way to catch a permissive default that survived from development.

## 7. Reload semantics

| Mode | Implementation | Use for |
|---|---|---|
| Restart-only | Refuse or ignore changes; document the required restart | Pools, listeners, credentials, TLS, worker concurrency |
| Atomic snapshot | Build and validate a new immutable object, then swap a single reference | Log level, non-security feature defaults |
| Coordinated reload | Signal every replica, validate, then swap | Changes that must be consistent across instances |
| Forbidden | No reload path; change requires a new release | Security boundaries and schema-affecting values |

Rules:

- A request must read one snapshot for its whole lifetime. Do not let half a request see old CORS and new TLS settings.
- Validate the new snapshot before swapping; never replace a good snapshot with an invalid one.
- If reload fails, keep the old snapshot and emit an error. Do not crash a running service on a bad hot reload.
- Record which keys are reloadable in the schema, not in a wiki that drifts.

## 8. Configuration for tests

- Inject a settings object into the unit under test instead of mutating process-wide environment variables.
- Provide a documented fixture with every required key and safe fake values.
- Keep one test that runs the real loader against a missing key and a malformed value; mocking the validator hides startup defects.
- Never use production secrets in tests. Use ephemeral credentials scoped to a disposable environment.
- Reset environment mutations between tests; leaked variables cause order-dependent failures.

## Sources

- The Twelve-Factor App, *Config* (checked 2026-12-07): https://12factor.net/config
- Docker documentation, *Build secrets* (checked 2026-12-07): https://docs.docker.com/build/building/secrets/
- Kubernetes documentation, *Good practices for Kubernetes Secrets* (checked 2026-12-07): https://kubernetes.io/docs/concepts/security/secrets-good-practices/
- OWASP Cheat Sheet Series, *Secrets Management* (checked 2026-12-07): https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html
- Node.js documentation, *Environment variables* (checked 2026-12-07): https://nodejs.org/api/environment_variables.html
- Microsoft Learn, *.NET configuration* (checked 2026-12-07): https://learn.microsoft.com/dotnet/core/extensions/configuration
- JSON Schema, *Draft 2020-12* (checked 2026-12-07): https://json-schema.org/draft/2020-12
