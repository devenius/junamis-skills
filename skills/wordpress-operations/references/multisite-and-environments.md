# Multisite and environments

## Multisite topology

A WordPress multisite network is one codebase and one database serving many sites.

| Table | Scope |
|---|---|
| `wp_users`, `wp_usermeta` | Network-wide users |
| `wp_blogs`, `wp_blogmeta`, `wp_sitemeta` | Network registry and settings |
| `wp_<blog_id>_posts`, `_options`, `_postmeta`, ... | Per-site content |

Key constants in `wp-config.php`: `MULTISITE`, `SUBDOMAIN_INSTALL`, `DOMAIN_CURRENT_SITE`, `PATH_CURRENT_SITE`, `SITE_ID_CURRENT_SITE`, `BLOG_ID_CURRENT_SITE`.

Operational consequences:

- Plugins are activated network-wide; a bad plugin can break every site.
- Updates affect the whole network; stage the network, not one site.
- Backups must include all tables; a single-site export is incomplete.
- A search-replace across the network is risky because each site has its own URL. Prefer per-site, reviewed replacements.
- Shared object cache needs per-site key prefixes.

Useful commands:

```bash
wp core is-installed --network
wp site list
wp site create --slug=demo
wp --url=https://example.com/site2 option get siteurl
wp db export --all-tables network-backup.sql   # verify flags with wp help db export
```

`wp site empty` deletes a site's content. Confirm the ID twice.

## Environment model

Keep at least local/CI, staging and production. They should differ only in configuration, not in code versions.

| Concern | Staging | Production |
|---|---|---|
| Code | Same commit as production | Tagged release |
| Database | Anonymized copy | Real |
| Debug | On, logged | Off (`WP_DEBUG_DISPLAY` false) |
| Email | Captured or sandboxed | Real, monitored |
| Cron | Manual | System cron |
| Search engines | Discouraged | Allowed |
| Payment keys | Test/sandbox | Live, restricted |

## Promotion order

1. Deploy code to production (backward compatible with the old database).
2. Run migrations or `wp core update-db`.
3. Flush caches.
4. Smoke test.
5. If needed, roll back code first, then the database.

Never copy the production database over staging without anonymizing customer data, and never copy staging configuration over production.

## Host migration

1. Export the database and archive files.
2. Copy to the new environment, matching PHP and database majors.
3. Import, then search-replace the domain with a reviewed tool.
4. Rotate salts and secrets.
5. Verify before switching DNS, and keep the old environment warm for rollback.
