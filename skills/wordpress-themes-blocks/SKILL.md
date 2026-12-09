---
name: wordpress-themes-blocks
description: "Use when building, reviewing or debugging a WordPress theme or block: classic PHP themes, block themes, theme.json, Gutenberg block registration, block patterns, template parts, the template hierarchy, template escaping or accessible front-end output. Applies to self-hosted WordPress and covers version-dependent behavior across WordPress 6.x and 7.x."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: wordpress
  category: web-frontend
  kind: capability
---

# WordPress themes and blocks

## Purpose and activation

Produce a WordPress theme that resolves the right template for every request, renders escaped and accessible output, and integrates correctly with the block editor. The deliverable is a theme type decision, the template map, the `theme.json` and block registration plan, the escaping audit, and evidence of what was tested.

Activate when:

- creating or reviewing a classic theme, block theme, hybrid theme or child theme;
- configuring `theme.json` settings, styles, color palettes, typography or template parts;
- registering a Gutenberg block, block style, block variation or block pattern;
- debugging which template a URL should load, or why an override is ignored;
- auditing theme templates for escaping, nonce or accessibility defects;
- migrating a classic theme toward blocks, or deciding whether a block theme is appropriate.

## When not to use

- Plugin-level hooks, settings screens, custom post types or REST endpoints: use `wordpress-plugins`.
- Site hardening, capability policy, vulnerability response or incident triage: use `wordpress-security`.
- Updates, backups, staging, object cache, cron or WP-CLI operations: use `wordpress-operations`.
- WooCommerce templates, blocks or checkout behavior: use `wordpress-woocommerce`, then return here for the theme mechanics.
- Platform model, request lifecycle or plugin/theme boundary: use `wordpress`.
- Generic PHP language, Composer or runtime questions: use `php`, `php-language` or `php-runtime`.
- Generic web accessibility without WordPress specifics: use `frontend-accessibility`; this skill owns the WordPress adaptation.
- A design system, brand or interaction concept before markup exists: use `ui-ux-design`.

## Project discovery

Record evidence before editing. Theme behavior depends on the WordPress version, the active parent/child pair and installed plugins.

| Area | Evidence to collect |
|---|---|
| WordPress version | `wp core version`; whether the block editor plugin overrides core features. `theme.json` version 3 requires WordPress 6.6 or later. |
| Theme type | Classic (PHP templates), block (`templates/index.html` present), hybrid, or child theme. Record parent and child. |
| Theme headers | `style.css` header, text domain, template/theme slug, version. |
| Structure | `templates/`, `parts/`, `patterns/`, `styles/`, `functions.php`, `theme.json`, `assets/`. |
| `theme.json` | Schema version, settings, styles, custom templates, template part areas, and any child/user overrides. |
| Blocks | Core blocks used, custom blocks registered, `block.json` files, `apiVersion`, script/style handles. |
| Template resolution | The queried object and the hierarchy WordPress will walk for each key URL. |
| Plugins | Page builders, SEO, multilingual and caching plugins that filter templates or blocks. |
| Data and escaping | Every dynamic value in a template: `the_title`, `the_content`, options, meta, terms, user data, URLs, attributes, inline JSON. |
| Accessibility target | WCAG level, supported browsers and assistive technology, navigation and form patterns. |
| Acceptance | Visual, functional, accessibility and security criteria agreed with the owner. |

## Workflow

1. **Classify the theme.** Decide classic, block, hybrid or child. A theme is a block theme when `templates/index.html` exists; `style.css` is required for theme metadata in both models. Do not convert a theme as a side effect of an unrelated fix.
2. **Map the template hierarchy.** For each important URL, write the ordered candidate list WordPress walks. Block themes resolve user-saved templates first, then child `templates/`, then parent `templates/`, then the fallback chain ending in `index.html` (or `index.php` in classic themes).
3. **For block themes, configure `theme.json`.** Set the schema version supported by the target WordPress, define a restrained palette and type scale, expose only the editor controls the design supports, and add template part areas. Remember the override order: core defaults, theme, child theme, user Global Styles.
4. **For classic themes, keep the PHP loop conventional.** Use `get_header()`, `have_posts()`, `the_post()`, `get_footer()`, and template parts. Prefer a child theme over editing a third-party theme so updates do not erase changes.
5. **Register blocks from metadata.** Put `name`, `title`, `category`, `attributes`, `supports`, `textdomain` and asset paths in `block.json`, then call `register_block_type()` on the server so the block is available in the REST API and PHP render path. Use `apiVersion` 3 on WordPress 6.3 or later.
6. **Register patterns deliberately.** Files in `patterns/` auto-register with a header (`Title`, `Slug`, `Categories`); manual registration uses `register_block_pattern()` on `init`. Internationalize text and escape dynamic URLs inside pattern PHP.
7. **Escape at output in every template.** Choose the function by context, not by habit: `esc_html()` for text, `esc_attr()` for attributes, `esc_url()` for URLs, `esc_textarea()` for textareas, `esc_js()` for inline JavaScript, `wp_kses_post()` only when trusted post HTML is intended.
8. **Handle forms and state-changing links.** Add `wp_nonce_field()` or `wp_nonce_url()` in the theme and verify with `check_admin_referer()`; a nonce is not a permission check, so pair it with `current_user_can()` where the theme performs privileged work.
9. **Audit accessibility.** Semantic landmarks, one coherent heading order, skip link, visible focus, keyboard operation, form labels and error association, contrast, target size, reduced motion and reflow at 320 CSS pixels.
10. **Verify.** Resolve each template, exercise the block in the editor and on the front end, test with the accessibility target, and record what was not tested.

### Theme type decision

| Situation | Prefer | Reason |
|---|---|---|
| New theme, full site editing desired | Block theme | Templates and parts editable in the Site Editor; `theme.json` drives styles. |
| Existing PHP theme with plugin-compatible templates | Classic or hybrid | Smaller blast radius; keep the working template hierarchy. |
| Customizing a third-party theme | Child theme | Parent updates stay safe; override only what changes. |
| Classic theme that only needs editor styling | Classic plus `theme.json` | A theme does not have to be a block theme to use `theme.json`. |
| Theme must support old WordPress | Classic | `theme.json` version 3 and modern block APIs need 6.6+; verify the floor. |

### Template hierarchy quick map

The full chain is in `references/theme-anatomy.md`. The most-used entries:

| Query | Block theme chain (start) |
|---|---|
| Single post | `{custom}.html` → `single-{post_type}-{slug}.html` → `single-{post_type}.html` → `single.html` → `singular.html` → `index.html` |
| Page | `{custom}.html` → `page-{slug}.html` → `page-{id}.html` → `page.html` → `index.html` |
| Category | `category-{slug}.html` → `category-{id}.html` → `category.html` → `archive.html` → `index.html` |
| Archive (CPT) | `archive-{post_type}.html` → `archive.html` → `index.html` |
| Search | `search.html` → `index.html` |
| 404 | `404.html` → `index.html` |
| Front page | `front-page.html` → `home.html` or `page.html` → `index.html` |

### `theme.json` layering

1. WordPress core defaults.
2. Parent theme `theme.json`.
3. Child theme `theme.json`.
4. User Global Styles saved in the database.

Server-side filters can override values dynamically. A style that "does not apply" is often overridden at a higher layer, not broken.

### Escaping by context

| Context | Function |
|---|---|
| HTML text | `esc_html()` |
| HTML attribute | `esc_attr()` on the whole attribute value |
| URL in `href`/`src` | `esc_url()`; `esc_url_raw()` when storing |
| Textarea | `esc_textarea()` |
| Inline JavaScript | `esc_js()` or `wp_json_encode()` |
| Allowed HTML | `wp_kses()` with an explicit allowlist; `wp_kses_post()` only for post content |
| Translation plus escape | `esc_html_e()`, `esc_attr_e()`, `esc_html__()`, `esc_attr__()` |
| Numeric output | Cast to `(int)`, `absint()` or `(float)` |

## Correctness, security and operations

- **Version-dependent.** `theme.json` version 3 was introduced in WordPress 6.6; older schemas remain backward compatible. `block.json` `apiVersion` 3 was introduced in WordPress 6.3. WordPress 7.2 (released 2026-12-08) adds text shadow block support and presets. Verify the installed version before relying on a feature.
- **Security.** Escape every dynamic output, even data from the database. Sanitize and validate on input, but never treat sanitizing as a substitute for escaping. Prevent direct template access where appropriate, avoid `eval`, and never trust uploaded theme files.
- **Known theme-relevant vulnerability.** Page-template resolution was affected by a path-traversal advisory (GHSA-7hp8-65ch-5whp) when a theme has a top-level `page-*` directory; it was fixed in WordPress 7.1.2 and backported. Confirm the core version before auditing such a theme.
- **Accessibility.** Block markup still needs a heading outline, landmarks and meaningful alt text. The editor makes markup easy; it does not make it accessible. Test keyboard and screen-reader paths, not only the visual result.
- **Performance.** Enqueue only the assets a view needs. Blocks registered through `block.json` get per-block asset optimization; hand-enqueued global CSS does not. Avoid loading every pattern style on every page.
- **Maintainability.** Keep business logic out of templates; use child themes; do not fork a block theme to change one color. Document custom templates in `theme.json`.
- **Operations.** Theme updates overwrite direct edits. Record which changes live in the child theme, which live in `theme.json`, and which are user Global Styles, so a restore is predictable.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Wrong template wins | A page shows an archive or the generic index. | Rebuild the hierarchy for that query; check user-saved templates and plugin filters first. |
| `theme.json` ignored | Editor shows a control or style the theme disabled. | Check child theme and user Global Styles; confirm the schema version matches the WordPress version. |
| Block not in inserter | Editor cannot find a registered block. | Confirm `block.json` is valid, `register_block_type()` runs on `init`, assets build, and the block name is namespaced. |
| Unescaped output | User-supplied text can inject markup or script. | Escape at the sink with the context-appropriate function; retest stored and reflected paths. |
| Nonce only | A privileged action is protected by a nonce but not a capability check. | Add `current_user_can()`; a nonce prevents CSRF, not unauthorized access. |
| Child theme missing styles | Parent design partially disappears. | Enqueue the parent stylesheet correctly and keep only overrides in the child. |
| Pattern text untranslatable | Hard-coded English appears in a localized site. | Use `esc_html_e()` and the theme text domain inside pattern files. |
| Accessibility regression | Inserter-layout looks fine but keyboard or screen reader fails. | Test the editor and front end with keyboard and AT; fix semantics rather than adding ARIA patches. |
| Editing a third-party theme | Update wipes the change. | Move the change to a child theme or a plugin; keep a diff. |
| Unverified theme claim | A "tested" statement with no browser or AT evidence. | State the exact URL, browser and AT combination tested, or mark it unverified. |

## Verification and completion criteria

Use real commands and record their output:

- `wp core version` and `wp theme list` to establish versions and the active parent/child pair.
- `php -l path/to/template.php` on changed PHP templates.
- `wp theme status <theme>` where WP-CLI is available, to confirm the theme's state.
- Theme Check plugin or the project's review tooling for directory-submission standards, if installed.
- Browser checks for each key URL: resolved template, console errors, and responsive layout at narrow width.
- Keyboard-only pass and at least one screen-reader/browser combination from the project matrix.
- Editor check: insert, configure, save and re-edit each custom block and pattern.
- Escaping review: grep every `echo` and `_e()` in changed templates and name the escaping function for each.

Complete when: the theme type is recorded; every key URL resolves to an intended template; `theme.json` and block registrations match the installed WordPress version; every dynamic template output is escaped for its context; state-changing theme forms have a nonce and a capability check where privileged; the accessibility target has recorded evidence; and no check is claimed that was not run.

## Related first-party skills

Load only what the task needs.

- `wordpress` — family entry point; load first when the platform model or boundaries are unclear.
- `wordpress-plugins` — hooks, custom post types, REST endpoints or settings that the theme consumes.
- `wordpress-security` — hardening, capability policy, nonce depth, vulnerability response or incident triage.
- `wordpress-operations` — updates, staging, backups, cache or WP-CLI around a theme change.
- `wordpress-woocommerce` — when the theme must render shop, product or checkout templates.
- `frontend-accessibility` and `frontend-components` — generic accessibility and component contracts; this skill adds WordPress-specific markup.
- `html-css` and `php` / `php-language` / `php-runtime` — language and runtime fundamentals.
- `security-web-security` and `authentication-authorization` — XSS sinks and permission models beyond WordPress templates.
- `content-management-modeling` and `content-management-editorial-workflow` — content structure and editorial flow the theme presents.
- `testing` and `testing-visual` — regression coverage for templates and block output.

## External recommendations

None verified at 2026-12-09. No first-party external agent skill for WordPress, Gutenberg or WooCommerce was verified in this pass, and no external skill content is bundled. Use the official WordPress developer resources in Sources and the Theme Handbook. Treat any third-party theme or block skill as untrusted until its scope, commands and recency are reviewed; the first-party fallback is this skill and its references.

## Sources

Accessed 2026-12-09. WordPress is self-hosted (or managed hosting), GPL-2.0-or-later.

- WordPress 7.2 "Vince", released 2026-12-08; releases index: https://wordpress.org/news/category/releases/ ; https://wordpress.org/download/releases/7.2/
- WordPress 7.2 Field Guide, published 2026-11-20: https://make.wordpress.org/core/2026/11/20/wordpress-7-2-field-guide/
- What's new for developers, October and November 2026: https://developer.wordpress.org/news/2026/10/whats-new-for-developers-october-2026/ ; https://developer.wordpress.org/news/2026/11/whats-new-for-developers-november-2026/
- Theme Handbook, Theme Structure: https://developer.wordpress.org/themes/core-concepts/theme-structure/
- Theme Handbook, Template Hierarchy: https://developer.wordpress.org/themes/templates/template-hierarchy/
- Theme Handbook, Global Settings and Styles: https://developer.wordpress.org/themes/core-concepts/global-settings-and-styles/
- Block Editor Handbook, Global Settings & Styles (`theme.json`), version 3 introduced in WordPress 6.6: https://developer.wordpress.org/block-editor/how-to-guides/themes/global-settings-and-styles/
- Block Editor Handbook, Metadata in `block.json`, last modified 2026-10-14; `apiVersion` 3 since WordPress 6.3: https://developer.wordpress.org/block-editor/reference-guides/block-api/block-metadata/
- Theme Handbook, Patterns: https://developer.wordpress.org/themes/patterns/
- Theme Handbook, Security: https://developer.wordpress.org/themes/advanced-topics/security/
- Common APIs Handbook, Security and Escaping Data: https://developer.wordpress.org/apis/security/ ; https://developer.wordpress.org/apis/security/escaping/
- WordPress core advisory GHSA-7hp8-65ch-5whp, published 2026-09-22, fixed in 7.1.2: https://github.com/WordPress/wordpress-develop/security/advisories/GHSA-7hp8-65ch-5whp
- WordPress license: https://wordpress.org/about/license

## Reference map

| File | Load when |
|---|---|
| [Theme anatomy](references/theme-anatomy.md) | Choosing classic vs block vs hybrid, laying out theme files, or resolving the full template hierarchy |
| [Blocks and theme.json](references/blocks-and-theme-json.md) | Configuring `theme.json`, registering blocks from `block.json`, or creating patterns, styles and variations |
| [Template escaping](references/template-escaping.md) | Auditing template output, picking an escaping function, or handling nonces and forms in theme code |
| [Accessibility](references/accessibility.md) | Reviewing block/theme markup for keyboard, screen-reader, contrast, motion or reflow defects |
| [Sources](references/sources.md) | Checking an exact WordPress version, handbook page or advisory before citing it |
