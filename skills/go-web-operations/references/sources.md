# Sources

Opened for this skill on 2026-12-08. Versions are those shown at that time.

| Source | Version / date | Used for |
|---|---|---|
| https://go.dev/doc/devel/release | Go 1.27.4 (2026-11-10), Go 1.26.11 (2026-11-10) | Current release and support policy |
| https://pkg.go.dev/net/http | go1.27.4 (2026-11-10) | `Server` timeouts, `Shutdown`, `RegisterOnShutdown`, `MaxHeaderBytes`, `Request.Context` |
| https://pkg.go.dev/net/http/pprof | go1.27.4 (2026-11-10) | Registered paths, GET requirement since Go 1.22, profiles and parameters |
| https://go.dev/doc/go1.22 | Go 1.22 release notes | pprof GET change and `ServeMux` patterns |
| https://go.dev/blog/routing-enhancements | 2024-02-13 | Route precedence and conflicts |
| https://pkg.go.dev/database/sql | go1.27.4 (2026-11-10) | Pool close and `DBStats` for readiness and saturation |

## Caveats

- No Go toolchain, container runtime or cluster was available while authoring; no build, deploy, probe transition or profile was executed.
- `net/http` and `net/http/pprof` documentation describes the latest release; older projects may differ.
- Kubernetes probe and rollout behaviour depends on the cluster version and manifest; read the project's actual manifest.
- Container base images and registries change; pin and verify the ones the project uses.
