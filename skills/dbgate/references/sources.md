# Sources

All web facts below were checked on **2026-12-09** against official or project-primary sources. Versions and edition matrices drift; re-check before acting.

| Topic | Version / date | Source URL |
|---|---|---|
| DbGate latest release | v7.3.7, 2026-11-30 | https://github.com/dbgate/dbgate/releases/latest |
| DbGate documentation (overview, engines, editions, platforms) | checked 2026-12-09 | https://docs.dbgate.io/dbgate/ |
| DbGate connection screen (credential modes, read-only, SSH, SSL) | checked 2026-12-09 | https://docs.dbgate.io/dbgate/getting-started/connection/index.html |
| DbGate environment variables (web auth, permissions, connections, roles, storage) | checked 2026-12-09 | https://docs.dbgate.io/dbgate/customization/env-variables/ |
| DbGate administration (Team Premium, `/admin.html`, storage DB) | checked 2026-12-09 | https://docs.dbgate.io/dbgate/admin/ |
| DbGate permissions (basic, database, table scope) | checked 2026-12-09 | https://docs.dbgate.io/dbgate/admin/permissions/ |
| DbGate Team Premium on Docker (state, `/root/.dbgate`, storage DB) | checked 2026-12-09 | https://docs.dbgate.io/dbgate/getting-started/installation/docker-tp/ |
| DbGate database operations (schema editor, deploy, compare, backup) | checked 2026-12-09 | https://docs.dbgate.io/dbgate/database-operations/ |
| DbGate compare & deploy models (Premium) | checked 2026-12-09 | https://docs.dbgate.io/dbgate/database-operations/model-compare-deploy/ |
| DbGate feature comparison by edition | checked 2026-12-09 | https://www.dbgate.io/compare/ |
| DbGate pricing | checked 2026-12-09 | https://www.dbgate.io/pricing/ |
| DbGate Community image | checked 2026-12-09 | https://hub.docker.com/r/dbgate/dbgate |
| DbGate README (GPL-3.0, engine list, Premium markers) | checked 2026-12-09 | https://github.com/dbgate/dbgate/blob/master/README.md |
| pgAdmin 4 | 9.19, 2026-10-29 | https://www.pgadmin.org/news/ ; https://www.pgadmin.org/licence/ |
| DBeaver Community | 26.3.0, 2026-11-30 | https://dbeaver.io/download/ ; https://github.com/dbeaver/dbeaver |
| Adminer | 6.3.2, 2026-12-04 | https://www.adminer.org/en/ ; https://hub.docker.com/_/adminer |
| Prisma Studio | 0.38.0, 2026-12-03 | https://www.prisma.io/studio ; https://github.com/prisma/studio/releases |

## Notes and limits

- The per-engine Community/Premium split is the weakest fact: the docs table uses checkmark images that do not survive text extraction. The split in this skill follows the editions prose and the README's explicit "(Premium)" markers. Confirm against a rendered page before publishing a per-engine list.
- The web UI being HTTP-only, and therefore needing a TLS proxy, is a deployment fact (documented configuration plus community deployment write-ups), not a single explicit sentence in the docs. Verify in your deployment.
- `READONLY_` and the permission system are DbGate-level controls, not database grants. The exact statements DbGate will block is documented only indirectly; verify on your version.
- No tool was executed and no backup was restored while writing this skill; all engine and feature statements are documentary.
