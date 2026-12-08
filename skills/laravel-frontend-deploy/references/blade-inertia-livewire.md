# Blade, Inertia and Livewire

## When to load this reference

Load when choosing how a Laravel page should render, mixing server-rendered views with a client framework, or debugging a view that renders the wrong data or none.

## Decision table

| Situation | Prefer | Reason |
|---|---|---|
| Forms, dashboards, mostly static pages | Blade | Simple, fast, progressive enhancement |
| App-like navigation with many client components | Inertia | Server routing and props, client rendering |
| Rich interactivity validated on the server | Livewire | No hand-written JS for round-trips |
| One interactive widget on an otherwise static page | Blade plus a small island | Keep the boundary small |
| Offline, heavy canvas, complex client state | Frontend framework, separate | Server round-trips are the wrong model |

## Blade

- Escaping: `{{ $value }}` runs `e()`. `{!! $value !!}` is raw. Only render trusted, sanitized HTML raw; everything user-supplied is escaped.
- Forms: `@csrf` on every state-changing form; `@method('PUT')` for spoofed verbs; `@error('field')` for messages.
- Layouts: components with `@props` and slots are preferred over `@extends` with implicit globals.
- Helpers: `@can`/`@cannot` for UI hints only. The server still authorizes the action (`laravel-security`).
- Data: never query inside a loop in a view. Prepare data in the controller and eager-load relations (`laravel-data`).
- Stacks: `@push`/`@stack` for per-page assets; keep the layout owning the `@vite` call.

## Inertia

- Install the server adapter (`inertiajs/inertia-laravel`) and one client adapter (Vue, React or Svelte). Keep them the same version line.
- Root view (`resources/views/app.blade.php`) contains `@vite`, `@inertia` and `@inertiaHead`.
- `Inertia::render('Invoices/Index', ['invoices' => ...])` returns JSON for `X-Inertia` requests and HTML for the first load.
- Shared props live in `HandleInertiaRequests::share()`. Shadow only what every page needs; never share the whole user model or secrets.
- Use lazy/optional props for expensive data and partial reloads for filters.
- Asset versioning: the version key invalidates client assets on deploy; bump it when the build changes.
- Authorization still happens on the server before props are built; a hidden button is not a check.

## Livewire

- Component class plus a Blade template. State lives on the server; `wire:model` binds inputs, `wire:click` calls methods.
- Verify the installed major: asset injection, component syntax and validation attributes changed between majors.
- Validate on the server with rules or a FormRequest equivalent; client hints are not validation.
- Keep one component focused. A component that queries everything becomes a second controller.
- Authorization: call `$this->authorize(...)` or a policy inside actions, not only in the template.

## Mixing them

- Define the boundary: an Inertia page owns its tree; a Livewire component owns a region; Blade owns the shell.
- Avoid Inertia inside Livewire or Livewire inside an Inertia page without a concrete reason; two request lifecycles confuse state and tests.
- Assets: one Vite entry per boundary, listed in `vite.config.js`.

## Failure patterns

| Symptom | Cause | Fix |
|---|---|---|
| Unescaped output | `{!! !!}` on user data | Escape; sanitize if HTML is required |
| 419 page | Missing CSRF token | `@csrf`, correct cookie domain |
| Inertia page flashes | Non-Inertia response for an Inertia visit | Return `Inertia::render` consistently |
| Shared prop leak | Whole model shared | Explicit fields only |
| Livewire 404 assets | Stale or wrong major conventions | Check installed version and publish/inject as documented |
| N+1 in view | Relation accessed in loop | Eager-load in the controller |

## Verification

- A feature test asserting the rendered view or Inertia props shape.
- A browser check of one escaped and one raw (trusted) output.
- For Livewire, a test of the action including the unauthorized case.
