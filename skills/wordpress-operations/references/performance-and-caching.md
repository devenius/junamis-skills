# Performance and caching

Measure, change one layer, measure again. A WordPress request pays for PHP boot, database queries, remote HTTP calls and rendering; each has a different fix.

## Where time goes

| Layer | Symptom | First tool |
|---|---|---|
| Server/PHP | High TTFB on every page | OPcache status, `php -v`, server metrics |
| Database | Slow queries, spikes in admin | Slow query log, Query Monitor, `wp db size` |
| Object cache | Repeated identical queries | Query Monitor; check for a persistent drop-in |
| Page cache | Anonymous pages rebuild every hit | Response headers, host cache settings |
| CDN | Slow static assets, far-away users | Asset timing, cache headers |
| Plugins/theme | One page much slower | Disable on staging, bisect |

## Persistent object cache

- WordPress has an in-memory object cache per request. A persistent backend (Redis or Memcached) keeps it between requests via `wp-content/object-cache.php`.
- Confirm the drop-in is active with `wp eval 'var_dump(wp_using_ext_object_cache());'` and flush with `wp cache flush`.
- Multiple sites sharing one backend must use distinct key prefixes or salts, or they will read each other's data.
- A cache backend that is down can slow every request while it retries. Monitor it and define a failover.
- Don't cache what must be fresh: cart, checkout, account pages, nonces, and anything personalized.

## Page cache and CDN

- Cache anonymous HTML; bypass logged-in users and sensitive paths.
- Set correct `Cache-Control` for dynamic responses.
- Purge on content change, and test that a purge actually reaches the edge.
- Keep static assets fingerprinted and long-lived.

## Database hygiene

```bash
wp db size --tables
wp transient delete --expired
wp option list --autoload=on --fields=option_name,option_value   # inspect large autoloaded values
```

- Large autoloaded options are loaded on every request; find and remove the offenders.
- Expired transients and orphaned metadata accumulate; back up before deleting.
- Add indexes through the owning plugin or a reviewed migration, not ad-hoc `ALTER TABLE` in production.

## PHP and OPcache

- Run a supported PHP version; check extensions (opcache, redis, mysqli).
- Enable OPcache in production and size it for the codebase.
- Validate OPcache settings after deploy; stale bytecode after a release is a classic "old code still running" bug.

## Change checklist

1. Capture a baseline (TTFB, page time, query count).
2. Change one thing.
3. Capture the same measurement under the same conditions.
4. Keep the change only if the evidence is positive.
5. Document the setting and who owns it.
