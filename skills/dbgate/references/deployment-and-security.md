# Deployment and security

Checked 2026-12-09 against DbGate 7.3.7 documentation. Re-verify flags and defaults for your installed version.

## Choosing the shape

| Question | Desktop | Self-hosted web (Docker/NPM) | Team Premium |
|---|---|---|---|
| One operator on one machine | Best fit | Overkill | Overkill |
| Several people share connections | Not without sharing a machine | Community with `LOGIN`/`PERMISSIONS` | Best fit |
| Central identity (OAuth/OIDC, LDAP/AD) | No | Limited env-based options | Yes, admin UI |
| Fine-grained per-database/table roles | No | Coarse `LOGIN_PERMISSIONS_<login>` | Yes, roles and permissions |
| Administration UI at `/admin.html` | No | No | Yes |
| Native backup/restore of SQL engines | Premium only | Premium/Team | Yes |

Prefer the desktop app for a single operator. Use the Community web app for a small shared read-mostly instance. Move to Team Premium only when central identity, per-user roles or the administration UI are genuinely required; otherwise you take on a storage database and more operational surface for nothing.

## Web transport and TLS

DbGate's web server serves HTTP; it does not terminate TLS itself. Put it behind a reverse proxy (or a VPN) and forward to the container port (3000 by default in the Docker examples). The proxy owns certificates, HSTS and access logging.

Minimal nginx shape (adapt names and paths; this is standard proxy configuration, not a DbGate feature):

```nginx
server {
  listen 443 ssl;
  server_name dbgate.example.internal;
  ssl_certificate     /etc/ssl/certs/dbgate.crt;
  ssl_certificate_key /etc/ssl/private/dbgate.key;

  location / {
    proxy_pass http://127.0.0.1:3000;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
  }
}
```

Do not publish port 3000 on a public interface. If the instance is only for operators, bind it to localhost or a private network and reach it over VPN.

## Environment hardening (Community web / Docker)

Documented variables that matter for exposure:

- `LOGIN`, `PASSWORD` — credentials for the web app. Set them; do not run open.
- `LOGIN_PASSWORD_<login>`, `LOGIN_PERMISSIONS_<login>` — per-login credentials and permissions.
- `PERMISSIONS` — comma-separated permission list; `~` revokes. Example: `~connections/*,connections/con1`.
- `BASIC_AUTH` — basic auth for web and API instead of the JWT login form; cannot be used with OAuth.
- `SKIP_ALL_AUTH` — disables authentication. Never set it in production.
- `TOKEN_LIFETIME` — access-token lifetime (default `1d`).
- `SHELL_CONNECTION`, `SHELL_SCRIPTING` — allow shell-defined connections and custom JavaScript; both are disabled by default for security. Leave them off.
- `SINGLE_CONNECTION`, `SINGLE_DATABASE` — restrict the instance to one connection/database.
- `READONLY_<conn>` / "Is read only" on a connection.
- `ALLOWED_DATABASES_<conn>`, `ALLOWED_DATABASES_REGEX_<conn>` — limit which databases are visible.

Team Premium keeps most settings in the storage database and the admin UI; only basic settings stay in environment variables. `ADMIN_PASSWORD` protects `/admin.html`; if unset, DbGate prompts for an admin password on first use.

## State to back up

- Docker: the `/root/.dbgate` volume holds settings, logs and files. Team Premium additionally uses an external storage database (MySQL, PostgreSQL, SQL Server or Oracle) for connections, users, roles and permissions.
- The container is stateful: logged-in sessions, query execution state, temp/result files, open transactions and open connections live in it. Multiple containers behind a load balancer are not supported.
- Back up both the `.dbgate` volume and the storage database, encrypted, and restore-test them. They may contain database credentials.

## Permission layers

1. **DbGate UI/API permissions** — what the app lets a login or role do (connections, databases, tables, widgets, files, dbops).
2. **Database grants** — what the engine accepts from the connecting user.

Layer 1 is not a security boundary against layer 2. A user who is "read content" in DbGate but connects with a write-capable database account can still write through another tool. Create a per-purpose database user, and make DbGate's read-only mode and permissions match it. The distinction is documented only indirectly; verify behaviour on your version rather than assuming DbGate will block a specific statement.
