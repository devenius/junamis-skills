# WordPress security sources

## When to load this reference

Load before citing a permission recommendation, capability/nonce rule, database privilege statement, advisory or version in a hardening report or incident record, or when recording the evidence behind a security decision.

## What counts as a source here

Prefer, in order:

1. WordPress release notes, security releases and published advisories for a specific issue;
2. the WordPress Advanced Administration and Hosting handbooks for server, permission and database guidance;
3. the Common APIs Handbook for nonces, validation, escaping and capabilities;
4. plugin/theme developer documentation for the component in question;
5. vendor or commercial intelligence for severity, clearly labeled as one input;
6. the site's own configuration, grants, logs and test evidence for anything environment-specific.

An undated blog post, a scanner marketing page or a forum rumor is not evidence for a version-specific claim.

## Source register

| Source | Supports in this skill | Version or date |
|---|---|---|
| [WordPress 7.2 release](https://wordpress.org/download/releases/7.2/) | Current release | Released 2026-12-08; checked 2026-12-09 |
| [WordPress releases](https://wordpress.org/news/category/releases/) | Release and security history | Living index; checked 2026-12-09 |
| [Hardening WordPress](https://developer.wordpress.org/advanced-administration/security/hardening/) | File permissions, database privileges, `wp-config.php`, `DISALLOW_FILE_EDIT` | Last modified 2026-10-14 |
| [Changing File Permissions](https://developer.wordpress.org/advanced-administration/server/file-permissions/) | Ownership, 755/644, `wp-config.php` 400/440 | Checked 2026-12-09 |
| [Hosting Handbook: Security](https://make.wordpress.org/hosting/handbook/security/) | Non-privileged users, recommended modes, update needs | Checked 2026-12-09 |
| [wp-config.php](https://developer.wordpress.org/apis/wp-config-php/) | Configuration constants | Checked 2026-12-09 |
| [Security overview](https://developer.wordpress.org/apis/security/) | Guiding principles | Checked 2026-12-09 |
| [Validating Data](https://developer.wordpress.org/apis/security/data-validation/) | Validation vs sanitization, strict comparison | Checked 2026-12-09 |
| [Escaping Data](https://developer.wordpress.org/apis/security/escaping/) | Context-specific escaping | Last modified 2025-05-22 |
| [Nonces](https://developer.wordpress.org/apis/security/nonces/) | Lifetime, CSRF scope, not authorization | Checked 2026-12-09 |
| [Checking User Capabilities](https://developer.wordpress.org/plugins/security/checking-user-capabilities/) | Roles vs capabilities | Checked 2026-12-09 |
| [Common Vulnerabilities](https://developer.wordpress.org/apis/security/common-vulnerabilities/) | SQL injection, XSS, CSRF | Checked 2026-12-09 |
| [Understand and use WordPress nonces properly](https://developer.wordpress.org/news/2023/08/understand-and-use-wordpress-nonces-properly/) | Nonce misuse, pluggable verification | Checked 2026-12-09 |
| [Theme security](https://developer.wordpress.org/themes/advanced-topics/security/) | Escaping in themes | Checked 2026-12-09 |
| [WordPress Security](https://wordpress.org/about/security/) | Responsible disclosure and security team process | Checked 2026-12-09 |
| [GHSA-7hp8-65ch-5whp](https://github.com/WordPress/wordpress-develop/security/advisories/GHSA-7hp8-65ch-5whp) | Page-template path traversal; fixed in 7.1.2 | Published 2026-09-22 |
| [WordPress license](https://wordpress.org/about/license) | GPL-2.0-or-later | Checked 2026-12-09 |

## Version statements used in this skill

- WordPress 7.2 "Vince" was released 2026-12-08. Security patches move quickly; re-check the version before claiming one.
- Only the latest WordPress version is officially supported; the Security Team backports fixes to older branches as a courtesy.
- The page-template path-traversal advisory GHSA-7hp8-65ch-5whp was published 2026-09-22 and fixed in 7.1.2, with backports.
- `theme.json` version 3 requires WordPress 6.6+; `block.json` `apiVersion` 3 requires 6.3+.
- WordPress runs on self-hosted or managed hosting; the operator owns the server and database.

## Normative versus advisory

- **Normative:** the WordPress handbook statement for the version in use, the installed code, and a published advisory for an affected range.
- **Advisory:** vendor severity scores, scanner verdicts, agency blog posts and WAF rule sets. They inform prioritization but do not prove a site is affected or clean.
- **Project-specific:** the host's configuration, the site's user roles, the actual database grants and the owner's risk tolerance.

Do not turn a scanner marketing claim into a confirmed compromise, or a missing header into a breach.

## What this reference does not source

- Theme and block development: `wordpress-themes-blocks`.
- Plugin architecture and hooks: `wordpress-plugins`.
- Updates, backups, staging, cache and WP-CLI: `wordpress-operations`.
- WooCommerce data and payment surfaces: `wordpress-woocommerce`.
- Generic HTTP/browser security: `security-web-security`.
- Secret storage and rotation: `security-secrets`.
- Dependency provenance and SBOM: `security-supply-chain`.
- Organization-wide incident command: `reliability-incident-response`.
- Legal or privacy notification: the owner's legal process.

## Maintenance note

Re-check this register on each WordPress security release, when an advisory changes the affected range, or when the hosting handbook changes a permission recommendation. Record the version and date checked; never update a permission or advisory claim from memory.
