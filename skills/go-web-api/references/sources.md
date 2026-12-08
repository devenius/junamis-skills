# Sources

Opened for this skill on 2026-12-08. Versions are those shown at that time; a project may pin older ones.

| Source | Version / date | Used for |
|---|---|---|
| https://go.dev/doc/devel/release | Go 1.27.5 (2026-12-04), Go 1.26.11 (2026-11-10) | Current release and support policy |
| https://pkg.go.dev/net/http | go1.27.5 (2026-12-04) | `Server` timeouts, `Shutdown`, `MaxBytesReader`, `Request.Context`, `ServeMux` |
| https://go.dev/doc/go1.22 | Go 1.22 release notes | ServeMux patterns, `PathValue`, `GODEBUG=httpmuxgo121` |
| https://go.dev/blog/routing-enhancements | 2024-02-13 | Precedence, conflicts, `GET`/`HEAD`, `{$}` |
| https://pkg.go.dev/database/sql | go1.27.5 (2026-12-04) | Context methods, `ErrNoRows`, `BeginTx` |
| https://proxy.golang.org/github.com/go-chi/chi/v5/@latest | v5.5.0 (2026-10-14) | Chi latest |
| https://proxy.golang.org/github.com/gin-gonic/gin/@latest | v1.12.0 (2026-02-28) | Gin latest |
| https://proxy.golang.org/github.com/labstack/echo/v4/@latest | v4.16.6 (2026-11-20) | Echo v4 latest |

## Caveats

- No Go toolchain was available while authoring, so the snippets were not compiled or tested.
- Standard-library documentation on pkg.go.dev describes the latest release; older projects may lack `ServeMux` patterns or newer APIs.
- Router versions are latest tags from the module proxy, not the version in any particular project.
- Driver error codes (for example PostgreSQL SQLSTATE values) are database-specific; confirm against the driver and server version in use.
