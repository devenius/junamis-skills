# Hardening baseline

## When to load this reference

Load when setting file permissions and ownership, configuring `wp-config.php`, scoping database grants, deciding an update policy, or tightening users, HTTPS and admin access. It expands step 4-6 of the main workflow.

## Order of work

1. Patch and remove components.
2. Fix identity and access.
3. Fix file ownership and permissions.
4. Configure `wp-config.php` and the server.
5. Scope database privileges.
6. Add monitoring and backups.

Changing permissions before patching can lock you out of updates. Keep a rollback and a tested backup for each step.

## File ownership and permissions

The WordPress documentation assumes the web server runs a standard setup, with the site's own user owning files. On shared hosting with `suexec` the PHP process runs as the file owner, which changes what is needed.

| Path | Recommended | Why |
|---|---|---|
| WordPress root | Files writable only by the site user | Core updates run as the owner. `.htaccess` may need to be writable if WordPress manages rewrite rules. |
| `wp-admin/`, `wp-includes/` | Writable only by the site user | Application logic; the web server must not rewrite it. |
| `wp-content/` | Writable by the site user and, where required, the web server | Holds uploads and installed extensions. |
| `wp-content/themes/` | Site user only unless the built-in editor is desired | Theme code is executable. |
| `wp-content/plugins/` | Site user only | Plugin code is executable. |
| `wp-content/uploads/` | Writable by the app; PHP execution denied | User content must be servable but not runnable. |
| `wp-config.php` | 400 or 440 steady state | Contains database credentials and salts. |

Commands from the documentation:

```bash
find /path/to/wordpress -type d -exec chmod 755 {} \;
find /path/to/wordpress -type f -exec chmod 644 {} \;
```

Never use 777. Even an upload directory does not need it: when PHP runs as the owner, 755 is enough. Set `wp-config.php` tighter than the default 644.

Automatic updates run as the file owner and set files to 0644 and directories to 0755.

## wp-config.php

```php
define( 'DISALLOW_FILE_EDIT', true );   // removes edit_themes/edit_plugins/edit_files
define( 'DISALLOW_FILE_MODS', true );   // also blocks installs/updates; use when deployments own updates
define( 'FORCE_SSL_ADMIN', true );
define( 'WP_DEBUG', false );            // production
define( 'WP_DEBUG_LOG', false );
define( 'WP_DEBUG_DISPLAY', false );
```

- `DISALLOW_FILE_MODS` also disables the file editor; set it only when the deployment pipeline handles updates, otherwise the site stops receiving them from the dashboard.
- Keep `wp-config.php` out of the web root where the host allows it: it can sit one directory above the WordPress installation.
- Deny direct web access to `wp-config.php` at the server if it is reachable.
- Replace the authentication keys and salts with fresh values from https://api.wordpress.org/secret-key/1.1/salt/ during incident recovery; that invalidates existing cookies.
- Do not commit `wp-config.php` or credentials to version control.

## Database least privilege

For normal operation the WordPress user needs only `SELECT`, `INSERT`, `UPDATE`, `DELETE` on its own database:

```sql
CREATE DATABASE wordpress;
CREATE USER 'wp_user'@'localhost' IDENTIFIED BY '...';
GRANT SELECT, INSERT, UPDATE, DELETE ON wordpress.* TO 'wp_user'@'localhost';
```

- No global privileges. Remove `FILE`, `SUPER`, `GRANT OPTION`, `PROCESS` and cross-database grants.
- Restrict the host (`localhost` or a specific app host), not `%`.
- One database and user per site so a compromise cannot read sibling sites.
- Schema changes needed by core and plugin updates (`CREATE`, `ALTER`, `DROP`, `INDEX`, sometimes `REFERENCES`) are the tension: WordPress explicitly warns that revoking them can break updates. Either keep them and rely on other controls, or grant them temporarily around a tested update window and revoke afterwards.
- Take a full, tested backup before any privilege change.
- Disable unneeded database features such as remote TCP connections when you administer the server.

## Users and authentication

- One administrator per person; no shared admin account. Editors and authors get only their capabilities.
- Remove or reassign content from stale users, and delete unused accounts.
- Strong unique passwords; a password manager; 2FA for every administrator.
- Application passwords for integrations instead of storing a user password.
- Limit or protect `wp-login.php` and XML-RPC; do not rely on hiding the login URL as the only control.
- Review sessions and application passwords after any suspected compromise.

## Updates

- Keep core, plugins, themes and PHP updated. Security releases are backported to older branches as a courtesy, but only the latest branch is officially supported.
- Enable auto-updates for minor/security releases where the deployment allows it. Major releases deserve staging first.
- Remove unused themes and plugins rather than updating them forever.
- Replace abandoned components; an unmaintained plugin is a standing vulnerability.
- Treat nulled or unknown-source plugins as malware.

## Server and transport

- HTTPS everywhere; HSTS only when every subdomain is ready.
- Secure, HTTP-only cookies for admin sessions where the host supports them.
- Restrict admin access by network or SSO where the threat model justifies it, with a fallback.
- Keep PHP and the web server current; disable dangerous PHP functions where the application allows.
- Deny directory listing and PHP execution in uploads.
- A WAF is defense in depth, not a replacement for patching.

## Backups and monitoring

- Automated, encrypted backups with one copy off the host and a tested restore.
- Retain enough history that a compromise older than the latest backup can still be recovered.
- File integrity monitoring for core and plugin/theme directories, admin-user changes and new scheduled tasks.
- Forward logs off-box where feasible; local logs can be deleted by an attacker.

## Verification

- `stat -c '%a %U:%G %n' wp-config.php` shows 400/440.
- `find . -type d -perm /o+w` and `find . -type f -perm /o+w` return nothing unexpected.
- `SHOW GRANTS FOR 'wp_user'@'localhost';` shows only the intended database and privileges.
- A test upload succeeds and is not executed as PHP.
- A staging update run succeeds after any privilege change.
- Admin login works with 2FA and HTTPS.
