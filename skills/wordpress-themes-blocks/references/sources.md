# WordPress theme and block sources

## When to load this reference

Load before citing a WordPress version, handbook page, block API detail or security advisory in a review or report, or when recording the evidence behind a theme decision.

## What counts as a source here

Prefer, in order:

1. the WordPress core release notes, field guide and developer notes for a behavior change;
2. the Theme Handbook and Block Editor Handbook on developer.wordpress.org for documented APIs and template behavior;
3. the WordPress Common APIs Handbook for security primitives;
4. core Trac tickets, GitHub pull requests and published security advisories for exact fixes;
5. vendor blogs and tutorials only for practice, clearly separated from documented behavior;
6. the project's own theme, plugins, WordPress version and test evidence for anything specific to the site.

A remembered behavior, an undated blog post or a marketplace claim is not evidence. Record the WordPress version and the date checked.

## Source register

| Source | Supports in this skill | Version or date |
|---|---|---|
| [WordPress 7.2 release](https://wordpress.org/download/releases/7.2/) | Current release; default theme Ipsum; 7.2 feature set | Released 2026-12-08; checked 2026-12-09 |
| [WordPress releases](https://wordpress.org/news/category/releases/) | Release history and security releases | Living index; checked 2026-12-09 |
| [WordPress 7.2 Field Guide](https://make.wordpress.org/core/2026/11/20/wordpress-7-2-field-guide/) | Developer features and breaking changes in 7.2 | Published 2026-11-20; checked 2026-12-09 |
| [What's new for developers (November 2026)](https://developer.wordpress.org/news/2026/11/whats-new-for-developers-november-2026/) | 7.2 changes including `theme.json` state styles | Checked 2026-12-09 |
| [Theme Structure](https://developer.wordpress.org/themes/core-concepts/theme-structure/) | Required files and standard folders | Checked 2026-12-09 |
| [Template Hierarchy](https://developer.wordpress.org/themes/templates/template-hierarchy/) | Candidate order per query type | Checked 2026-12-09 |
| [Templates](https://developer.wordpress.org/themes/templates/templates/) | Template locations and block-theme requirements | Checked 2026-12-09 |
| [Global Settings and Styles](https://developer.wordpress.org/themes/core-concepts/global-settings-and-styles/) | `theme.json` purpose, structure and precedence | Checked 2026-12-09 |
| [Global Settings & Styles reference](https://developer.wordpress.org/block-editor/how-to-guides/themes/global-settings-and-styles/) | Schema version 3, introduced in WordPress 6.6 | Checked 2026-12-09 |
| [Metadata in block.json](https://developer.wordpress.org/block-editor/reference-guides/block-api/block-metadata/) | Block metadata, `apiVersion` 3 since 6.3 | Last modified 2026-10-14; checked 2026-12-09 |
| [Patterns](https://developer.wordpress.org/themes/patterns/) | Pattern registration and categories | Checked 2026-12-09 |
| [Theme Security](https://developer.wordpress.org/themes/advanced-topics/security/) | Escaping, XSS, CSRF, SQL injection in themes | Checked 2026-12-09 |
| [Security overview](https://developer.wordpress.org/apis/security/) | Guiding principles | Checked 2026-12-09 |
| [Escaping Data](https://developer.wordpress.org/apis/security/escaping/) | Escaping function per context | Last modified 2025-05-22; checked 2026-12-09 |
| [Nonces](https://developer.wordpress.org/apis/security/nonces/) | Nonce lifetime and non-authorization limits | Checked 2026-12-09 |
| [Common Vulnerabilities](https://developer.wordpress.org/apis/security/common-vulnerabilities/) | SQL injection, XSS, CSRF examples | Checked 2026-12-09 |
| [GHSA-7hp8-65ch-5whp](https://github.com/WordPress/wordpress-develop/security/advisories/GHSA-7hp8-65ch-5whp) | Page-template path traversal; fixed in 7.1.2 | Published 2026-09-22; checked 2026-12-09 |
| [WordPress license](https://wordpress.org/about/license) | GPL-2.0-or-later | Checked 2026-12-09 |

## Version statements used in this skill

- WordPress 7.2 "Vince" was released on 2026-12-08. Patch releases move quickly; re-check before claiming a version.
- `theme.json` version 3 was introduced in WordPress 6.6. Older versions remain backward compatible. A schema version newer than the installed WordPress can silently ignore features.
- `block.json` `apiVersion` 3 was introduced in WordPress 6.3.
- Block patterns have existed since WordPress 5.4; `patterns/` auto-registration and pattern categories have grown across later releases.
- Attachment pages have not been enabled by default on new installations since WordPress 6.4.
- WordPress is self-hosted or on managed hosting; it is not a hosted SaaS platform like Shopify.

## Normative versus advisory

- **Normative for behavior:** the installed WordPress core code, release notes and handbook statement for the version in use.
- **Advisory:** tutorials, agency posts and conference talks. They explain practice but do not define the API.
- **Project-specific:** the theme's own support policy, accessibility target and design system.

Do not turn a tutorial recommendation into a compatibility claim without checking the installed version.

## What this reference does not source

- Plugin architecture and hooks: `wordpress-plugins`.
- Hardening, capabilities and incident response depth: `wordpress-security`.
- Updates, backups, cache and WP-CLI operations: `wordpress-operations`.
- WooCommerce block and template specifics: `wordpress-woocommerce`.
- Generic accessibility method: `frontend-accessibility`.
- Generic PHP language and runtime: `php`, `php-language`, `php-runtime`.

## Maintenance note

Re-check this register when a WordPress major release ships, when the Theme or Block Editor Handbook changes a template/block API, or when a core security advisory affects themes. Record the date and version checked; never update a compatibility claim from memory.
