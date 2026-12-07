# Failure modes and recovery

## When to load this reference

Load when classes are missing or wrong in the browser, the compiled CSS is stale or oversized, a build fails after adding Tailwind, a migration changed rendering, or dark mode and container queries behave inconsistently between environments.

## Triage before editing

Establish evidence in this order; later steps are meaningless if the first one fails.

1. **Resolved version.** Read `node_modules/tailwindcss/package.json` and every `@tailwindcss/*` integration package.
2. **Actual build path.** Identify the command used by production, not only the dev server.
3. **Entry stylesheet.** Confirm the file that contains `@import "tailwindcss";` (v4) or the `@tailwind` directives (v3).
4. **Compiled artifact.** Find the emitted CSS file and search it for a known class.
5. **Browser evidence.** Check the computed value, matched rule and selector order in DevTools.

Write down which step fails. A missing class and an overridden class have different causes.

```bash
# search every emitted stylesheet, not only the obvious bundle
rg -n --glob '*.css' '\.text-3xl|\.bg-brand-600' dist build public 2>/dev/null
```

## Missing CSS

| Observation | Likely cause | Recovery |
|---|---|---|
| Class appears in markup, absent from compiled CSS | Built dynamically (`bg-${color}-600`) | Replace with a complete static class in a lookup map. |
| Only classes from one folder are absent | Source tree is ignored or outside the scan root | Add `@source "../path"` or set `source("../src")`. |
| Classes from a package are absent | Package sits in `node_modules` or `.gitignore` | Register the package with `@source` or publish compiled CSS. |
| Whole stylesheet is empty | Integration not registered, wrong entry file, or CLI not run | Run the production build and inspect the config. |
| Class exists but variant does not | Variant was not generated or is misspelled | Confirm the variant exists in the installed major; check `@custom-variant`. |
| Class exists only in dev | Dev injects styles; production uses a stale file or different pipeline | Fix the production build, not the browser. |
| `@apply` fails in a module | No theme context in a separately processed file | Add `@reference "../app.css"` or use `var(--color-*)`. |
| Arbitrary value is ignored | Invalid CSS value, unescaped space, or ambiguous type | Use underscores for spaces and a type hint such as `text-(length:--size)`. |

Tailwind scans plain text. It cannot evaluate string concatenation, template expressions, server data or runtime class assembly. A safelist is a workaround for classes that cannot appear literally; a static map is the better fix.

## Wrong or stale advice

| Observation | Likely cause | Recovery |
|---|---|---|
| Recommending `theme.extend` in a v4 app | Major not discovered | Check for `@import "tailwindcss"` and `@theme`; use CSS-first tokens. |
| Recommending `@theme` in a v3 app | Major not discovered | v3 has no `@theme`; use `tailwind.config.js`. |
| `tailwind.config.js` edits have no effect in v4 | v4 does not auto-detect the JS config | Add `@config "./tailwind.config.js"` or move values into `@theme`. |
| `safelist` has no effect in v4 | Not supported from the JS config | Use `@source inline("...")`. |
| Plugin fails to load | v3 plugin passed to `@plugin`, or no v4 release | Use `@plugin "package"`; verify compatibility or stay on v3.4. |
| Prefix mismatch | v3 uses `tw-`, v4 uses `tw:` | Update the import and every class name together. |

## Output too large or duplicated

| Observation | Likely cause | Recovery |
|---|---|---|
| CSS contains utilities nobody uses | Broad `@source inline()` ranges, safelisted patterns or a wide theme namespace | Narrow sources and safelists; measure the compiled file before and after. |
| Preflight appears twice | Two Tailwind builds on one page | Keep one build per stylesheet; import compiled library CSS once. |
| Build scans the entire monorepo | Working directory is the repo root | Set `source("../app")` or run the build from the app directory. |
| Slow builds after adding CSS modules | Each module is processed separately | Prefer utility classes in markup; reduce module count. |
| CSS grows after a token change | A namespace was added without removing unused defaults | Remove the namespace with `--color-*: initial` or accept the generated utilities. |
| Source maps expose more than expected | Production source maps enabled | Disable or restrict them; never rely on obscurity for secrets. |

Measure the compiled file before and after. Do not claim a performance improvement from selector intuition without the file size, build time or runtime evidence.

## Migration regressions

v3→v4 changes that commonly look like bugs:

- `shadow-sm`, `shadow`, `rounded-sm`, `blur-sm` and `ring` now map to different values. Apply the documented renames (`shadow-sm`→`shadow-xs`, `ring`→`ring-3`, `rounded`→`rounded-sm`).
- Default border and divide color changed from `gray-200` to `currentColor`; default ring color changed from `blue-500` to `currentColor`.
- `outline-none` no longer means "invisible outline"; use `outline-hidden` to preserve the old accessibility behavior.
- `space-*` and `divide-*` selectors changed; layouts that relied on the old sibling selector may shift.
- Variant stacking order is left-to-right; order-sensitive stacks such as `first:*:pt-0` need reversal.
- CSS variable shorthand in arbitrary values changed from `bg-[--brand]` to `bg-(--brand)`.
- `hover` now only applies on devices that support hover; do not build essential behavior on hover.
- `transform-none` no longer resets individual `rotate`, `scale` and `translate` utilities.

Treat these as deliberate breaking changes. Fix them in the migration commit and compare screenshots at the same viewports.

## Dark mode and container queries

| Symptom | Cause | Recovery |
|---|---|---|
| Dark styles follow the OS only | Default `dark` variant uses `prefers-color-scheme` | Add `@custom-variant dark (&:where(.dark, .dark *));` or the data-attribute equivalent. |
| Flash of light theme on load | Toggle class applied after paint | Set the class in an inline head script before CSS renders. |
| Toggle changes the class but not styles | Custom variant selector does not match the element tree | Verify the selector matches an ancestor and that `dark:` classes are compiled. |
| Container variant never fires | Parent is missing `@container` | Add `@container` to the intended parent. |
| Nested component uses the wrong container | Nearest container is not the intended one | Name containers (`@container/main`) and target `@sm/main`. |
| `cqb`/`cqh` units do not work | Inline-size container only | Use `@container-size` for block-size units. |

## Build and dependency failures

- **PostCSS plugin missing.** v4 uses `@tailwindcss/postcss`, not `tailwindcss` as the plugin key. v3 uses `tailwindcss`.
- **Duplicate versions.** Inspect the lockfile and `pnpm why tailwindcss` / `npm ls tailwindcss`. A nested copy is a defect, not a feature.
- **Node version.** The upgrade tool requires Node.js 20 or newer; the repository may require a newer runtime. Report the actual error.
- **Vite/PostCSS conflict.** Remove the old PostCSS Tailwind entry when enabling the Vite plugin.
- **Sass pipeline.** v4 does not support Sass/Less/Stylus processing; do not "fix" a v4 failure by adding a preprocessor.

## Reporting a blocked result

Report `blocked` when the installed version, entry stylesheet, build command, browser matrix or source tree cannot be established, or when a required plugin lacks a compatible release. Name the missing artifact, state what was verified, and keep the recommendation conditional. Never fabricate a successful build or a visual result.

## Sources

- Tailwind CSS, *Upgrade guide*, *Compatibility*, *Detecting classes in source files*, *Dark mode*, *Responsive design*, v4.3 documentation. Accessed 2026-12-07.
- Tailwind CSS, *Functions and directives*, v4.3 documentation. Accessed 2026-12-07.
- Vite, *Features: CSS and PostCSS*, v8.4.1 documentation. Accessed 2026-12-07.
- PostCSS, *Documentation*, postcss.org/docs. Accessed 2026-12-07.
