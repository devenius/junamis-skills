# Updates and backups

Updates and backups are the same control loop: change safely, and be able to undo.

## Update layers

| Layer | How it updates | Default posture |
|---|---|---|
| WordPress core | Admin/auto-update, `wp core update` | Minor security releases auto; majors staged |
| Plugins | Per-plugin auto-update or manual | Selective, trusted plugins only |
| Themes | Per-theme auto-update or manual | Manual; staging first |
| Translations | Automatically | Low risk |
| Database schema | `wp core update-db` after core updates | Run explicitly and verify |

`WP_AUTO_UPDATE_CORE` controls core behavior: `true` (all), `'minor'` (minor only), `'major'` (major only), `false` (none). `AUTOMATIC_UPDATER_DISABLED` turns off the updater entirely. Plugin and theme auto-updates are per item and can be managed with `wp plugin auto-updates enable|disable|status`. Confirm current values with `wp config get WP_AUTO_UPDATE_CORE` and `wp plugin auto-updates status --all`.

Version note: constant semantics and UI labels are version-dependent. Check the documentation for the installed WordPress release.

## Update procedure

1. Read the changelog and the "tested up to" values; note breaking changes and security fixes.
2. Back up database and files.
3. Update on staging or a copy.
4. Run the database update if prompted.
5. Smoke test: front page, login, admin, forms, checkout if present, REST API, cron.
6. Check the PHP error log and the site health screen.
7. Deploy to production in the maintenance window; repeat the smoke test.
8. If it fails: restore, not improvise.

## Auto-update policy

- Enable auto-updates for security-critical, well-maintained plugins only when a tested backup exists.
- Never enable auto-updates for a plugin that is abandoned or known to break.
- Keep major core updates manual or staged.
- Review auto-update settings quarterly; a plugin's maintenance can change.

## Backup scope

A complete WordPress backup includes:

- the database (all tables, including network tables on multisite);
- `wp-content/uploads` and any other user-generated files;
- `wp-content/plugins`, `wp-content/themes` and `mu-plugins` (or the code repository that holds them);
- `wp-config.php` and server configuration (store securely, not in the web root).

Object cache contents and transient rows are rebuildable and do not need preservation.

## Restore drill

1. Provision a clean environment with the same PHP and database major versions.
2. Import the database and copy the files.
3. Fix URLs only if the target domain differs; use a reviewed search-replace.
4. Verify: login, a sample page, a media item, an order or form entry, plugin settings.
5. Record the elapsed time as the recovery time objective.

A backup never tested is an assumption. Keep at least one off-host, encrypted generation and a documented owner.
