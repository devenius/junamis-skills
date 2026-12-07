# Configuration sources and version register

## When to load this reference

Load when a configuration claim depends on a runtime, orchestrator, container builder or secret-store version; when you need the source behind precedence, injection or reload behavior; or when recording what was verified.

## Discovery commands

```bash
# Runtime and framework
node -p "process.version" 2>/dev/null
python3 --version 2>/dev/null
dotnet --version 2>/dev/null

# Environment and config readers
rg -n "process\\.env|os\\.environ|getenv|Environment\\.GetEnvironmentVariable|System\\.getenv|ConfigurationBuilder" . --glob '!node_modules'

# Build and deployment sources
rg -n "ARG |ENV |--build-arg|secret|\\.env|DATABASE_URL|API_KEY|TOKEN" Dockerfile* docker-compose* .github deploy k8s 2>/dev/null

# Artifact and history
docker history --no-trunc <image> 2>/dev/null
```

Read the installed versions and the deployment manifests. A documented default from the latest release may not apply to the project's runtime.

## Version register

| Component | Verify | Why it changes the advice |
|---|---|---|
| Runtime | Language and major version | Environment mutation, empty-string handling and startup hooks differ |
| Framework | Configuration binder and its order | Precedence and unknown-key behavior are framework-specific |
| Container builder | BuildKit support and secret-mount syntax | Legacy builders lack secret mounts and persist `ARG` in layers |
| Orchestrator | ConfigMap/Secret version, update propagation, env injection | Mounted files update eventually; env vars are fixed at start |
| Secret store | Reference syntax, rotation and caching | A reference may resolve once or refresh |
| Platform | Build args, environment variables, public prefixes | A public prefix inlines values into a client bundle |
| Base image | Init process and signal handling | Configuration reload hooks depend on the process model |
| Schema tooling | JSON Schema draft and validator behavior | Empty, unknown and coercion rules differ |

Record each version and the date inspected. Do not present a framework default as a platform guarantee.

## Source register

| Source | Supports | Limit |
|---|---|---|
| The Twelve-Factor App, *Config* | Configuration in the environment, strict separation from code | Principle, not a precedence implementation |
| Docker, *Build secrets* | Secret mounts versus `ARG`/`ENV` and layer persistence | BuildKit-specific; confirm builder support |
| Docker, *docker image history* | Inspecting layers for leaked values | Shows commands and metadata, not all file contents |
| Kubernetes, *ConfigMaps* | Non-secret configuration injection and update behavior | Mounted updates are eventual; env vars are not live |
| Kubernetes, *Secrets* | Secret objects and consumption | Base64 is encoding, not encryption; enable encryption at rest |
| Kubernetes, *Good practices for Secrets* | Access control, rotation and avoiding leaks | Cluster-specific controls |
| OWASP, *Secrets Management* | Storage, rotation and leakage prevention | Broad guidance; adapt to the platform |
| Node.js, *Environment variables* | `process.env` behavior and limitations | Node-specific |
| Python, *os.environ* | Environment mapping and mutation caveats | Python-specific; changes affect the process |
| Microsoft, *.NET configuration* | Providers, ordering and binding | .NET-specific; the project may use another loader |
| JSON Schema 2020-12 | Schema validation and type rules | Does not define source precedence |
| AWS Secrets Manager best practices | Managed secret storage and rotation | AWS-specific |

## Facts and their limits

- Environment variables are strings. Type conversion is the application's responsibility; a binder may coerce `"false"` or `""` unexpectedly.
- An empty string is not the same as an absent key. Many frameworks and shells preserve the difference; many binders do not.
- Kubernetes environment variables are fixed when the container starts. A changed Secret or ConfigMap does not update a running process that read env vars.
- Mounted ConfigMap and Secret volumes update eventually, not instantly, and the application must watch or re-read the file. SubPath mounts do not receive updates.
- A Secret is base64-encoded by default, not encrypted. Encryption at rest and RBAC are separate controls.
- Docker `ARG` and `ENV` values can persist in image history and layers. A later `rm` in the same layer may not remove them from an earlier layer.
- BuildKit secret mounts are available only during the build step that mounts them and are not stored in the final image.
- Public prefixes such as `NEXT_PUBLIC_`, `VITE_` and `PUBLIC_` inline values into client assets. They are public regardless of intent.
- A reload that mutates a shared object affects requests already in flight. An immutable snapshot per request is the safer model.
- Configuration precedence is a property of the loader, not of the twelve-factor principle. Test the resolved order.
- Invalid configuration should fail with a non-retryable exit; a transient secret-store outage is a different failure and may be retried with a bound.

## Citation format

Use the page title, the version or publication date, the access date and the canonical URL:

```text
Source, "Page title" (version or date; checked YYYY-MM-DD): https://...
```

Do not invent a default, a version number or a platform behavior. If the installed version cannot be determined, write `unverified` and name the evidence needed.

## What to record in the report

- Runtime, framework, orchestrator and secret-store versions inspected.
- Every key, its consumer, whether it is secret and its source per environment.
- The resolved precedence and the test that proved it.
- The startup validation output for missing, malformed, empty and unknown keys.
- Secret injection mechanism and artifact-scan evidence.
- Reload classification and the snapshot model.
- Drift results per environment.
- Sources checked with dates and claims that remain unverified.

## Sources

- The Twelve-Factor App, *Config* (checked 2026-12-07): https://12factor.net/config
- Docker documentation, *Build secrets* (checked 2026-12-07): https://docs.docker.com/build/building/secrets/
- Docker documentation, *docker image history* (checked 2026-12-07): https://docs.docker.com/reference/cli/docker/image/history/
- Kubernetes documentation, *ConfigMaps* (checked 2026-12-07): https://kubernetes.io/docs/concepts/configuration/configmap/
- Kubernetes documentation, *Secrets* (checked 2026-12-07): https://kubernetes.io/docs/concepts/configuration/secret/
- Kubernetes documentation, *Good practices for Kubernetes Secrets* (checked 2026-12-07): https://kubernetes.io/docs/concepts/security/secrets-good-practices/
- OWASP Cheat Sheet Series, *Secrets Management* (checked 2026-12-07): https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html
- Node.js documentation, *Environment variables* (checked 2026-12-07): https://nodejs.org/api/environment_variables.html
- Python documentation, *os — Miscellaneous operating system interfaces* (checked 2026-12-07): https://docs.python.org/3/library/os.html
- Microsoft Learn, *.NET configuration* (checked 2026-12-07): https://learn.microsoft.com/dotnet/core/extensions/configuration
- JSON Schema, *Draft 2020-12* (checked 2026-12-07): https://json-schema.org/draft/2020-12
- AWS Secrets Manager, *Best practices* (checked 2026-12-07): https://docs.aws.amazon.com/secretsmanager/latest/userguide/best-practices.html
