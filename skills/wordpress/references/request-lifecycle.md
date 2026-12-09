# Request lifecycle and template hierarchy

## Front-end request path

Based on the official Learn WordPress tutorial (last modified 2024-01-23). File names are core structure and stable across recent releases, but read the installed core when in doubt.

1. **`index.php`** is the entry point for front-end requests. It defines `WP_USE_THEMES` and requires `wp-blog-header.php`. With pretty permalinks the web server rewrites the request to `index.php`; without them the query string is passed through.
2. **`wp-blog-header.php`** requires `wp-load.php`, calls `wp()`, then requires `template-loader.php`.
3. **`wp-load.php`** defines `ABSPATH`, loads `wp-config.php` (or redirects to the setup screen), and requires `wp-settings.php`.
4. **`wp-config.php`** defines database constants, debug constants, salts and other configuration.
5. **`wp-settings.php`** builds the environment: core includes, database layer, multisite initialization, must-use plugins, network-activated plugins, active plugins, pluggable functions, theme `functions.php`, the query/rewrite/user globals, and finally fires `wp_loaded`.
6. **`wp()`** runs the main `WP` method: `parse_request()` matches rewrite rules to query variables, then `query_posts()` runs the main query (firing hooks such as `pre_get_posts`), then it handles 404s, sends headers and fires the `wp` action.
7. **`template-loader.php`** fires `template_redirect`, handles special requests (robots.txt, favicon, feeds, trackbacks), walks the template conditionals, applies `{$type}_template` filters, fires `template_include`, and includes the chosen template.

Key hooks along the path: `plugins_loaded`, `wp_loaded`, `pre_get_posts`, `wp`, `template_redirect`, `template_include`.

## Other entry points

- **Admin:** `wp-admin/index.php` loads `wp-admin/admin.php`. Admin hooks include `admin_init`, `admin_menu`, `admin_enqueue_scripts` and `admin_notices`.
- **AJAX:** `wp-admin/admin-ajax.php`, hooks `wp_ajax_{action}` and `wp_ajax_nopriv_{action}`.
- **REST API:** requests under `/wp-json/` route through the REST server; register routes on `rest_api_init`.
- **Cron:** `wp-cron.php` runs scheduled events on page loads unless a system cron or host runner is configured.
- **CLI:** WP-CLI bootstraps WordPress without a web request; some hooks run differently there.

## Template hierarchy overview

The hierarchy is the ordered search WordPress performs after a query is resolved.

1. The URL (permalink or query string) becomes query variables.
2. Those variables determine the query type: front page, home/blog index, single post, page, category, tag, custom taxonomy, custom post type archive, author, date, search, 404, attachment, embed.
3. For that type, WordPress tries specific names first (by slug, then by ID, then a generic name), then broader archives, then `index`.
4. The first template file that exists in the active theme wins; if none match, `index.php` (classic) or `index.html` (block) is used.

Two subtle rules:

- **Child versus parent themes.** A more specific template in the parent can beat a more general one in the child. The hierarchy is a single ordered list across both themes, not "child first, always".
- **Classic versus block themes.** Classic themes use PHP files; block themes use HTML templates plus `theme.json`. The hierarchy is the same; the file extensions differ.

Representative order for a single custom post type `product` with slug `dmc-12`:

`single-product-dmc-12.php` → `single-product.php` → `single.php` → `singular.php` → `index.php`

For a custom taxonomy `course` term `appetizers`:

`taxonomy-course-appetizers.php` → `taxonomy-course.php` → `taxonomy.php` → `archive.php` → `index.php`

For a custom post type archive:

`archive-product.php` → `archive.php` → `index.php`

The canonical diagram and per-type details are on the Template Hierarchy page in the Theme Handbook.

## How to debug what rendered

- Check `template_redirect` and `template_include` with a temporary, non-production filter that logs or returns the candidate list.
- `get_query_template( $type )` returns the resolved path for a type; `is_*()` conditionals tell you which branch the query matched.
- Confirm the query type first. A "wrong template" bug is often a wrong query: a page being treated as a search, or a custom post type archive resolving as the blog index.
- For block themes, inspect `templates/` and `parts/` in the active theme and any plugin-provided template overrides.

## Common traps

- Flushing rewrite rules on every request instead of once on activation.
- Expecting a child theme's general template to beat a parent's specific one.
- Editing a parent theme and losing the change on update.
- Assuming `home.php` when `front-page.php` exists, or the reverse.
- Testing the hierarchy on a site with permalinks disabled.
