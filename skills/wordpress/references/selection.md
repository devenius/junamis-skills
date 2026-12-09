# Selection

Use this when a task mentions WordPress but the owner of the work is not obvious.

## Step 1: classify the concern

| Concern | Owner |
|---|---|
| Plugin code, hooks, activation/upgrade, settings, custom post types/taxonomies, capabilities, REST endpoints | `wordpress-plugins` |
| Classic or block theme, template files, `theme.json`, Gutenberg blocks, patterns, template parts | `wordpress-themes-blocks` |
| Hardening, capability/nonce/sanitization review, file permissions, vulnerable plugin, incident triage | `wordpress-security` |
| WP-CLI, updates, staging, backup/restore, object cache, cron, multisite operations, performance | `wordpress-operations` |
| WooCommerce HPOS, hooks, Store API, checkout, product types, order statuses, gateways | `wordpress-woocommerce` (+ `ecommerce*`) |
| Platform architecture, request lifecycle, template hierarchy overview, hosting model, cross-domain routing | `wordpress` (this family entry) |

## Step 2: check for a cross-domain layer

| Layer | Owner | Signals |
|---|---|---|
| PHP language | `php-language` | Types, enums, closures, attributes, version-gated syntax |
| PHP runtime | `php-runtime` | FPM pools, opcache, memory limit, timeouts, sessions |
| PHP dependencies | `php-composer` | `composer.json`, autoloading, lockfile, platform requirements |
| Database | `mysql`, `database*` | Schema, indexes, query plans, transactions, migrations |
| Frontend | `frontend*`, `html-css` | Layout, components, CSS, accessibility |
| Security | `security*`, `authentication-authorization`, `security-secrets` | Threat model, authn/authz design, secrets, supply chain |
| DevOps | `devops*` | Server, containers, environments, CI/CD, releases |
| Content | `content-management*` | Modeling, editorial workflow, localization, migration |
| Commerce | `ecommerce*` | Money, inventory, order state, reconciliation |
| Testing | `testing*` | Test strategy and topology |
| Observability/reliability | `observability`, `reliability*` | Logs, metrics, incidents, rollback |

## Step 3: choose the smallest set

Rules of thumb:

- A WordPress symptom that is really a PHP fatal error: load `php`/`php-runtime`, keep only the WordPress seam.
- A theme layout that is really CSS or accessibility: load `frontend*`/`html-css`, keep the template question in `wordpress-themes-blocks`.
- A plugin that stores bad data: `wordpress-plugins` owns the plugin, `mysql`/`database*` owns the schema and transaction.
- A hacked site: `wordpress-security` plus `security-web-security`/`security-secrets`; `reliability-incident-response` if it is live.
- A checkout bug: `wordpress-woocommerce` for platform mechanics, `ecommerce-orders`/`ecommerce-cart` for invariants, `payments` for the provider.
- A slow site: `wordpress-operations` for WordPress-level causes, `php-runtime`/`mysql` for the runtime and database, `observability` for measurement.

## Step 4: state the boundary

In the report, name:

- the selected `wordpress-*` child (or that this family entry is enough);
- any cross-domain skills loaded and why;
- what is deliberately out of scope and who owns it;
- the evidence that would change the decision.

Never load the whole WordPress family by default. Family links are advisory, not transitive.
