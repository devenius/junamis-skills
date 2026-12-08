# Sources and version notes

## When to load this reference

Load when a Laravel frontend or deploy claim depends on a version or date, when recording what was reviewed, or when the project's installed versions differ from the anchors. Do not cite a page that was not opened; record the access date and the version selector actually used.

## Review register

| Source | Version / date | Used for | Status |
|---|---|---|---|
| Laravel documentation | 13.x selector | Blade, frontend, Vite, deployment, optimization | Opened 2026-12-08 |
| Laravel release notes | Laravel 13 (2026-03-17) | Support policy, PHP 8.3–8.5 | Opened 2026-12-08 |
| Vite documentation | v8.4.2 docs | Build tool, Node floor, Rolldown bundler | Opened 2026-12-08 |
| Vite releases | v8.4.2 (2026-12-08) | Current release | Opened 2026-12-08 |
| PHP supported versions | 8.2–8.6 on 2026-12-08 | PHP support context | Opened 2026-12-08 |

## Version-dependent behavior

- **Laravel major.** Optimization commands, middleware names, the health route (`withRouting(health: '/up')`) and frontend scaffolding changed across majors. Confirm in the installed app, not a tutorial.
- **Vite major.** Vite 8 requires Node 20.19+ or 22.12+ and bundles with Rolldown. Older Laravel projects may pin Vite 5 or 6 with a different Node floor and plugin options.
- **PHP support.** Laravel 13 supports PHP 8.3–8.5; php.net listed 8.6 as supported from 2026-11-19. A framework's supported range can lag the language.
- **Inertia and Livewire.** Both are separate packages with their own majors; read `composer.lock` and `package.json`. Livewire's asset injection and component conventions changed between majors.
- **Node tooling.** The local Node and package manager versions are not the framework's; read `package.json` engines and the lockfile.

## Claim-to-source map

| Claim | Source |
|---|---|
| Laravel 13 requires PHP 8.3 and supports 8.3–5 | Laravel release notes |
| `@vite` resolves entries through the manifest | Laravel Vite documentation |
| `public/hot` points `@vite` at the dev server | Laravel Vite documentation |
| `VITE_` variables are exposed to the client | Vite environment documentation |
| Vite 8 requires Node 20.19+/22.12+ | Vite getting-started documentation |
| Vite 8 bundles with Rolldown | Vite getting-started documentation |

## Recording new evidence

Record the page title, the version selector, the section, the URL and the access date. Prefer official Laravel, Vite, Node and PHP documentation. A search result or blog post is a lead, not evidence. Do not invent a command flag, default or release date.

If the installed version is unknown, say so and give the discovery command (`php artisan --version`, `npm ls vite`, `node -v`).

## Sources

- Laravel, *Frontend*. https://laravel.com/docs/frontend — accessed 2026-12-08.
- Laravel, *Blade Templates*. https://laravel.com/docs/blade — accessed 2026-12-08.
- Laravel, *Deployment*. https://laravel.com/docs/deployment — accessed 2026-12-08.
- Laravel, *Optimization*. https://laravel.com/docs/optimization — accessed 2026-12-08.
- Laravel, *Release Notes*. https://laravel.com/docs/releases — accessed 2026-12-08.
- Vite, *Getting Started*. https://vite.dev/guide/ — accessed 2026-12-08.
- Vite, *Environment Variables and Modes*. https://vite.dev/guide/env-and-mode — accessed 2026-12-08.
- Vite releases, v8.4.2. https://github.com/vitejs/vite/releases/tag/v8.4.2 — accessed 2026-12-08.
- PHP, *Supported Versions*. https://www.php.net/supported-versions.php — accessed 2026-12-08.
