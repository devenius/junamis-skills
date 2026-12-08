# Sources

All pages below were opened for this skill on 2026-12-08. Versions are the ones shown by the page at that time; a project may pin something older.

| Source | Version / date | Used for |
|---|---|---|
| https://go.dev/doc/devel/release | Go 1.27.4 (2026-11-10), Go 1.26.11 (2026-11-10); support policy | Current release and supported lines |
| https://go.dev/VERSION | `go1.27.4` | Cross-check of the latest version |
| https://go.dev/doc/go1.22 | Go 1.22 release notes | `ServeMux` method/wildcard patterns, `PathValue`, `GODEBUG=httpmuxgo121` |
| https://go.dev/blog/routing-enhancements | Published 2024-02-13 | Precedence, conflicts, `GET`/`HEAD`, `{$}` |
| https://pkg.go.dev/net/http | go1.27.4, published 2026-11-10 | `Server` timeouts, `Shutdown`, `MaxBytesReader`, `Request.Context` |
| https://pkg.go.dev/database/sql | go1.27.4, published 2026-11-10 | Pool settings, `BeginTx`, `ErrNoRows`, `DBStats` |
| https://proxy.golang.org/github.com/go-chi/chi/v5/@latest | v5.5.0 (2026-10-14) | Chi latest module |
| https://proxy.golang.org/github.com/gin-gonic/gin/@latest | v1.12.0 (2026-02-28) | Gin latest module |
| https://proxy.golang.org/github.com/labstack/echo/v4/@latest | v4.16.6 (2026-11-20) | Echo v4 latest module |

## Caveats

- The authoring sandbox has no Go toolchain, so no code in this skill was compiled or tested. Version facts come from the pages above, not from a local `go version`.
- `pkg.go.dev` renders the standard library for the latest release; a project on an older Go version may lack an API. Check the project's `go` directive and `go version`.
- Router module versions are latest tags from the Go module proxy, not a claim about any specific project's `go.mod`.
- `GODEBUG` settings can change routing behaviour without a code change; inspect the deployment environment as well as the source.
