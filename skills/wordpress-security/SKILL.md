---
name: wordpress-security
description: "Use when hardening, reviewing or responding to security on a self-hosted WordPress site: capability checks, nonces, sanitization and escaping, file permissions, wp-config and database least privilege, plugin and theme vulnerability response, or triage of a suspected compromise. Covers WordPress 6.x/7.x behavior and does not replace an authorization or incident-response skill for the wider system."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: wordpress
  category: security-identity
  kind: capability
---

# WordPress security

## Purpose and activation

Reduce the chance and the blast radius of a WordPress compromise, and give a defensible path when one is suspected. The deliverable is an inventory and threat picture, a hardening baseline with evidence, code-level controls for custom themes/plugins, an update and advisory process, and an incident record that separates confirmed facts from assumptions.

WordPress is self-hosted (or managed hosting), so the operator owns the server, database and file permissions. This skill does not authorize scanning or exploiting a live site.

Activate when:

- a WordPress site, theme or plugin needs a security review or hardening pass;
- custom code performs privileged actions, handles form/AJAX/REST input, or renders stored data;
- permissions, nonces or capability checks are missing or suspected;
- a plugin or theme advisory, abandoned dependency or suspicious file appears;
- there is a suspected compromise: unknown admin users, injected content, unexpected redirects, malware notice or unexplained file changes;
- database privileges, `wp-config.php`, or file ownership need to be tightened.

## When not to use

- Theme/block front-end work as the primary task: use `wordpress-themes-blocks`.
- Plugin architecture, hooks or settings APIs as the primary task: use `wordpress-plugins`.
- Updates, backups, staging and WP-CLI operations as the primary task: use `wordpress-operations`; this skill sets the security policy they enforce.
- Authorization design for a non-WordPress application, or a general permission model: use `authentication-authorization`.
- Generic HTTP/browser attack surface: use `security-web-security`; this skill applies it to WordPress primitives.
- Secret storage and rotation mechanics: use `security-secrets`.
- Dependency provenance and SBOM for a build pipeline: use `security-supply-chain`.
- Active incident command across many systems: use `reliability-incident-response`; this skill handles the WordPress-specific triage.
- Legal, privacy or breach-notification decisions: provide technical evidence, but do not make the legal call.
- Penetration testing or exploitation: out of scope without written authorization and an isolated target.

## Project discovery

Record evidence before changing permissions or code.

| Area | Evidence to collect |
|---|---|
| Versions | `wp core version`, every plugin/theme version, PHP version, database server version. WordPress 7.2 was released 2026-12-08. |
| Exposure | Public admin/login, XML-RPC, REST user endpoints, uploads, staging copies, `wp-config.php` reachability, directory listing. |
| Users | Roles, last login, stale accounts, shared accounts, admin count, 2FA status, application passwords. |
| Database | `DB_USER`, grants, host restriction, whether it is shared with other sites, backup state. |
| Files | Owner/group, mode of root, `wp-content`, uploads, `wp-config.php`, `.htaccess`, permissions of themes/plugins. |
| Configuration | `DISALLOW_FILE_EDIT`, `DISALLOW_FILE_MODS`, `WP_DEBUG` on production, auto-update policy, `FS_METHOD`, salts/keys age, HTTPS and `FORCE_SSL_ADMIN`. |
| Inventory | Plugin/theme source (wordpress.org, vendor, marketplace, nulled), abandonment status, custom code, mu-plugins and drop-ins (`object-cache.php`, `advanced-cache.php`, `db.php`, `sunrise.php`). |
| Hosting | Web server, WAF/CDN, backups, staging, PHP-FPM user, whether the web user can write to core. |
| Monitoring | Security advisories subscribed, file integrity, logs available and retention, previous incidents. |
| Acceptance | Availability constraints, change window, rollback, who authorizes containment. |

## Workflow

1. **Inventory before hardening.** List core, plugins, themes, mu-plugins, drop-ins, custom code and users with versions. An unpatched unknown plugin is a bigger risk than a missing header.
2. **Patch and remove first.** Update core and every maintained component; delete unused themes and plugins (inactive code is still executable if reachable); replace abandoned components. Enable automatic updates for minor/security releases where the deployment allows it.
3. **Reduce identity and access risk.** Remove stale users, apply least privilege (administrator only when required), require strong unique passwords and 2FA, and rotate shared credentials. Use application passwords instead of storing account passwords in scripts.
4. **Lock the file system.** Directories 755, files 644 by default; `wp-config.php` 400 or 440 in steady state (600/640 only temporarily while automation writes it, then revert). Never 777. Core and plugin files owned by the deployment user, not the web server; uploads writable but not executable as PHP.
5. **Configure `wp-config.php` and the server.** Keep it out of reach, set `DISALLOW_FILE_EDIT`, consider `DISALLOW_FILE_MODS` when deployments own updates, keep `WP_DEBUG` off in production, force HTTPS admin, and use fresh salts from the official generator. A separate database and user per site limits contamination.
6. **Apply database least privilege.** For normal operation the user needs `SELECT`, `INSERT`, `UPDATE`, `DELETE` on its own database only. No `FILE`, `SUPER`, `GRANT OPTION` or global privileges. Schema-changing privileges (`CREATE`, `ALTER`, `DROP`, `INDEX`) are needed by some updates; the WordPress documentation warns that revoking them can break updates, so elevate temporarily with a tested backup rather than assuming revocation is free.
7. **Fix application-level controls.** In custom code: validate and sanitize input, escape output by context, check capabilities on every privileged action, verify nonces for state changes, use `$wpdb->prepare()` for SQL, and give REST routes a real `permission_callback`.
8. **Put a vulnerability-response loop in place.** Subscribe to advisories, know which components are abandoned, decide patch vs mitigate (virtual patch/WAF) vs remove, and record the decision and date.
9. **Prepare for triage.** Verify that backups are recent, restore is tested, logs are retained off-box where possible, and you have clean copies of core and each component to compare against.
10. **Verify and document.** Record every control with the command or file that proves it and mark what could not be checked.

### Capability checks

- Check capabilities, not role names: `if ( ! current_user_can( 'manage_options' ) ) { ... }`. Roles are bundles of capabilities and can be edited.
- Use the capability that matches the action (`edit_post`, with the post ID, rather than `edit_posts`) so `map_meta_cap` can decide ownership.
- `is_admin()` answers "is this an admin request", not "is this user an administrator". Never use it for authorization.
- Enforce on the server for every entry point: admin pages, `admin-post.php`, `admin-ajax.php`, REST (`permission_callback`), cron callbacks, and front-end forms.
- Never trust a hidden field, a client-side check or a nonce as permission.

### Nonces

```php
// In the form:
wp_nonce_field( 'delete_item_' . $item_id, 'my_nonce' );

// On handling:
if ( ! isset( $_POST['my_nonce'] )
  || ! wp_verify_nonce( sanitize_text_field( wp_unslash( $_POST['my_nonce'] ) ), 'delete_item_' . $item_id ) ) {
    wp_die( esc_html__( 'Invalid request.', 'my-plugin' ) );
}
if ( ! current_user_can( 'delete_post', $item_id ) ) {
    wp_die( esc_html__( 'Not allowed.', 'my-plugin' ) );
}
```

- A nonce protects against CSRF; it is not authentication or authorization. Pair it with `current_user_can()`.
- Use `check_admin_referer()` in admin screens, `check_ajax_referer()` in AJAX, `wp_verify_nonce()` elsewhere.
- Nonces are pluggable: unslash and sanitize before verifying.
- Logged-out users share user ID 0; `nonce_user_logged_out` can substitute a session ID for critical guest actions.
- Make the action string specific. Do not reuse one nonce for unrelated actions.

### Sanitize early, escape late

| Input | Sanitize with |
|---|---|
| Plain text | `sanitize_text_field()` |
| Email | `sanitize_email()` |
| Key/slug | `sanitize_key()`, `sanitize_title()` |
| Integer | `absint()`, `(int)` |
| URL to store | `esc_url_raw()` |
| Rich HTML | `wp_kses_post()` with an explicit policy |
| File name | `sanitize_file_name()` |

Escape at output with the context function (`esc_html`, `esc_attr`, `esc_url`, `esc_textarea`, `esc_js`, `wp_json_encode`). Never substitute one for the other.

### File permission baseline

| Path | Typical mode | Note |
|---|---|---|
| Directories | 755 | 750 is fine when the group is restricted. |
| Files | 644 | 640 when group read is not needed. |
| `wp-config.php` | 400 or 440 | 600/640 only while being written. |
| `wp-content/uploads` | Writable by the app user | Must not execute PHP. |
| Themes/plugins | Owned by the deployment user | Web server should not need write access unless the built-in editor is used. |

## Correctness, security and operations

- **Version-dependent.** Core security releases and advisories change frequently. Verify the installed version; WordPress 7.2 was released 2026-12-08, and older branches receive backported fixes as a courtesy. The page-template path-traversal advisory GHSA-7hp8-65ch-5whp was fixed in 7.1.2.
- **Containment over cleverness.** Removing an unused plugin, restricting a user and updating core usually beats a custom firewall rule.
- **Defense in depth.** WAF, 2FA, least privilege, backups and monitoring each cover a different failure. A WAF is not a substitute for a patch.
- **Backups are part of security.** An untested backup is not a recovery plan. Keep one copy off the compromised host.
- **Performance.** Security plugins can be heavy; measure before adding layers that duplicate the host's controls.
- **Privacy.** Logs, malware samples and database dumps can contain personal data, tokens and customer content. Redact, restrict and set retention.
- **Operability.** Permission changes can break updates and uploads. Change one layer at a time, keep a rollback, and verify the site still updates, uploads and logs in.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Nonce mistaken for authorization | Any logged-in user can run a privileged action with a valid nonce. | Add the capability check; nonce only proves intent. |
| `is_admin()` used as authz | Front-end or AJAX request bypasses the check. | Check `current_user_can()` on every path. |
| Unescaped stored output | Admin or front-end XSS from post meta, options or user fields. | Escape at each sink; audit stored data; add tests. |
| Missing `permission_callback` | REST route exposes or mutates data anonymously. | Require a callback with a capability or signed-token check. |
| 777 or web-server-owned files | Any PHP compromise can rewrite core. | Correct ownership and modes; redeploy clean core. |
| Over-privileged DB user | SQL injection or a rogue plugin can drop or read other databases. | Scope grants to the site DB; remove `FILE`/`SUPER`/`GRANT OPTION`; keep schema elevation temporary. |
| Revoked DDL privileges | A core or plugin update fails halfway. | Restore the tested backup, temporarily grant the needed privilege, rerun the update, then re-tighten. |
| Abandoned plugin left active | Unpatched, known-exploited code stays reachable. | Replace or remove it; mitigate only as a stopgap. |
| "Cleaned" without evidence | Malware returns because a backdoor or rogue admin remained. | Follow the triage checklist; compare against clean sources; rotate salts and credentials. |
| Hidden-version hardening sold as security | No real reduction in risk. | Prioritize patching, least privilege and monitoring; treat obscurity as minor. |
| Unverified clean claim | Report says clean without a scan of files, users, database and scheduled tasks. | State exactly what was checked and what was not. |

## Verification and completion criteria

Record each check with its command and output:

- `wp core version`, `wp plugin list`, `wp theme list` for the inventory.
- `wp core verify-checksums` to detect modified core files; `wp plugin verify-checksums <plugin>` for wordpress.org-hosted plugins where available.
- `wp user list --role=administrator` and a review of application passwords.
- `wp config shuffle-salts` only as part of a deliberate session-invalidation plan; otherwise inspect key age.
- File modes: `find /path/to/wordpress -type d -exec stat -c '%a %n' {} +` and the same for files; confirm `wp-config.php` is 400/440.
- Database grants: `SHOW GRANTS FOR 'user'@'host';` in the database.
- Effective HTTPS and admin cookies in a browser; `WP_DEBUG` off on production.
- A code review of custom entry points for capability, nonce, sanitization and escaping, with each finding named.
- An update test in staging after any privilege or permission change.

Complete when: the inventory is recorded; maintained components are patched and unused ones removed; user, file, database and `wp-config.php` controls have evidence; custom code entry points have capability and nonce checks plus context escaping; an advisory-response owner and process exist; a tested backup exists; and every unverified item is explicitly listed.

## Related first-party skills

Load only what the task needs.

- `wordpress` — platform model and family boundaries.
- `wordpress-themes-blocks` — template escaping, theme hardening and accessibility.
- `wordpress-plugins` — plugin hooks, settings, REST endpoints and custom post types.
- `wordpress-operations` — updates, backups, staging, WP-CLI and cache.
- `wordpress-woocommerce` — commerce-specific data and payment surfaces.
- `security-web-security` and `security-secure-design` — HTTP sinks, headers, isolation and architecture.
- `authentication-authorization` and `authentication-sessions` — capability and session models beyond WordPress.
- `security-secrets` and `security-supply-chain` — credential handling and dependency provenance.
- `reliability-incident-response` and `reliability-rollback` — incident command and rollback outside WordPress.
- `php` / `php-runtime`, `mysql` / `postgresql` as applicable, `devops-deployment` and `observability` for the surrounding stack.
- `software-engineering` for safe destructive operations and approvals.

## External recommendations

None verified at 2026-12-09. No first-party external agent skill for WordPress security was verified in this pass, and no external skill content is bundled. Use the official WordPress security documentation, the Common APIs Handbook and the advisory sources in Sources. Treat any third-party security skill or scanner rule set as untrusted until its scope, commands and recency are reviewed. The first-party fallback is this skill and its references.

## Sources

Accessed 2026-12-09. WordPress is self-hosted or managed hosting, GPL-2.0-or-later.

- WordPress 7.2 "Vince", released 2026-12-08: https://wordpress.org/news/category/releases/ ; https://wordpress.org/download/releases/7.2/
- Hardening WordPress, last modified 2026-10-14: https://developer.wordpress.org/advanced-administration/security/hardening/
- Changing File Permissions: https://developer.wordpress.org/advanced-administration/server/file-permissions/
- Hosting Handbook, Security: https://make.wordpress.org/hosting/handbook/security/
- wp-config.php: https://developer.wordpress.org/apis/wp-config-php/
- Security overview and guiding principles: https://developer.wordpress.org/apis/security/
- Validating Data: https://developer.wordpress.org/apis/security/data-validation/
- Escaping Data, last modified 2025-05-22: https://developer.wordpress.org/apis/security/escaping/
- Nonces: https://developer.wordpress.org/apis/security/nonces/
- Checking User Capabilities: https://developer.wordpress.org/plugins/security/checking-user-capabilities/
- Common Vulnerabilities: https://developer.wordpress.org/apis/security/common-vulnerabilities/
- Theme security: https://developer.wordpress.org/themes/advanced-topics/security/
- WordPress Security page: https://wordpress.org/about/security/
- GHSA-7hp8-65ch-5whp, published 2026-09-22, fixed in 7.1.2: https://github.com/WordPress/wordpress-develop/security/advisories/GHSA-7hp8-65ch-5whp
- WordPress license: https://wordpress.org/about/license

## Reference map

| File | Load when |
|---|---|
| [Hardening baseline](references/hardening-baseline.md) | Setting file permissions, `wp-config.php`, database grants, updates, HTTPS, users or 2FA |
| [Application security](references/application-security.md) | Reviewing capabilities, nonces, sanitization/escaping, SQL, REST or file handling in custom code |
| [Vulnerability response](references/vulnerability-response.md) | An advisory, abandoned component or update decision needs a process |
| [Incident triage](references/incident-triage.md) | A compromise is suspected or confirmed and you need contain, identify, eradicate, recover |
| [Sources](references/sources.md) | Checking an exact version, permission recommendation, advisory or handbook page |
