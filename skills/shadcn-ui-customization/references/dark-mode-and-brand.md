# Dark mode and brand

## When to load this reference

Load when adding or repairing a theme toggle, preventing a flash of the wrong theme, supporting system preference, scoping a brand or tenant palette, or theming charts, sidebars and native controls consistently. Load before changing the `.dark` selector or introducing a theme provider.

## Choose the activation mechanism

| Mechanism | Selector | Use when |
|---|---|---|
| System preference only | `prefers-color-scheme` | There is no manual toggle and the product follows the OS |
| Class on the root | `.dark` on `html` | The project needs a user toggle; this is the shadcn/ui default |
| Data attribute | `[data-theme="dark"]` | The app already uses a theme attribute or multiple themes |
| Scoped brand | `[data-brand="acme"]` plus `.dark` | White-label or tenant-specific tokens |

The CSS variant and the applied attribute must match. If the CSS says `@custom-variant dark (&:is(.dark *))`, adding `data-theme="dark"` does nothing.

```css
@import "tailwindcss";
@custom-variant dark (&:is(.dark *));
```

The `:is(.dark *)` form applies `dark:` utilities to descendants of the element carrying `.dark`, which is normally `html`. Keep the root element and the selector consistent across server and client rendering.

## Required pieces

1. Resolve the theme before first paint: read the stored preference and system setting, then set the class or attribute on the document element.
2. Set `color-scheme` to `light`, `dark` or `normal` so scrollbars, form controls and the canvas match.
3. Provide a provider or script that updates the root when the preference changes.
4. Provide an accessible toggle: a real button, a programmatic name, and a state that reflects the current choice.
5. Persist the preference under a documented key, and offer a "system" option if the product promises it.
6. Avoid transitions on the first theme application; animate only after the theme is stable and only when motion is allowed.

A Next.js-style provider using `next-themes` follows the documented shape:

```tsx
"use client";

import * as React from "react";
import { ThemeProvider as NextThemesProvider } from "next-themes";

export function ThemeProvider({
  children,
  ...props
}: React.ComponentProps<typeof NextThemesProvider>) {
  return <NextThemesProvider {...props}>{children}</NextThemesProvider>;
}
```

```tsx
<html lang="en" suppressHydrationWarning>
  <body>
    <ThemeProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
    >
      {children}
    </ThemeProvider>
  </body>
</html>
```

The provider and its props are framework- and version-specific. Verify the installed package and the project's root layout before copying this shape.

## Prevent flash of the wrong theme

The browser can paint before a client provider runs. A blocking inline script in the document head can set the class from storage and `prefers-color-scheme` before paint. Tailwind's documented pattern is:

```js
document.documentElement.classList.toggle(
  "dark",
  localStorage.theme === "dark" ||
    (!("theme" in localStorage) &&
      window.matchMedia("(prefers-color-scheme: dark)").matches)
);
```

Security note: an inline script requires a nonce or hash under a strict Content Security Policy. Prefer the project's existing theme bootstrap or a server-rendered class when CSP makes inline scripts impractical. Do not weaken CSP just to remove a flash.

`suppressHydrationWarning` belongs on the element whose class or attribute is intentionally changed before hydration, normally `html`. It suppresses a warning; it does not fix a genuine mismatch.

## Dark mode pitfalls

| Pitfall | Why it happens | Fix |
|---|---|---|
| `dark:` utilities never apply | Applied attribute and custom variant disagree | Align `.dark` or the data attribute with the `@custom-variant` selector |
| Flash on reload | Theme resolved after paint | Bootstrap before paint or render the class on the server |
| Native controls stay light | `color-scheme` not set | Set `color-scheme` on the root for both themes |
| Portal content ignores theme | Portal mounted outside the themed subtree | Keep `.dark` on `html` or theme the portal root |
| Nested dark region inverts twice | A component sets `.dark` inside an already dark page | Scope tokens, not the variant, for local emphasis |
| Theme toggle inaccessible | Icon-only control with no name or state | Use a button with an accessible name and current-state text |
| Toggle changes but charts do not | Chart colors are hardcoded | Use `chart-*` tokens and retest both themes |
| Transition flicker | Transition applies during theme swap | Disable transitions on change, or animate only user-initiated motion |
| System change ignored | Listener registered once or not at all | Subscribe to `prefers-color-scheme` changes when in system mode |

## Brand strategy

Keep three things separate:

1. **Brand palette** — raw values such as `--brand-600`.
2. **Semantic roles** — `--primary`, `--ring`, `--chart-1` and their foreground pairs.
3. **Scope** — where the role overrides apply (`:root`, `[data-brand]`, a tenant route or a preview container).

```css
:root {
  --brand-600: oklch(0.54 0.21 255);
  --primary: var(--brand-600);
  --primary-foreground: oklch(0.99 0 0);
}

[data-brand="acme"] {
  --primary: oklch(0.48 0.16 150);
  --primary-foreground: oklch(0.99 0 0);
  --ring: oklch(0.6 0.13 150);
}
```

Rules:

- Brand color is not automatically a text color. Measure contrast for the actual pair and state.
- Do not use `primary` for both a brand surface and a semantic warning. Split the roles.
- Scope tenant brands on a stable ancestor; do not duplicate component files.
- Theme the sidebar and chart tokens when the brand is visible there. A branded page with an unbranded sidebar looks broken.
- Keep a brand preview or story that renders the main components in every supported brand and theme.

## Charts, sidebars and data display

- `chart-1` through `chart-5` are a palette, not a guarantee of distinguishability. Check series against each other, the background and common color-vision deficiencies.
- Provide a non-color cue: labels, patterns, markers, a legend with values or a table alternative.
- Sidebar tokens (`sidebar`, `sidebar-foreground`, `sidebar-primary`, `sidebar-accent`, `sidebar-border`, `sidebar-ring`) are separate roles. A brand override that changes only page tokens leaves the navigation inconsistent.
- Print, forced-colors and high-contrast modes can collapse custom colors. Verify the component remains legible and operable.

## Verification

1. Load with no stored preference and with each supported system preference.
2. Toggle light, dark and system; reload after each and confirm the first paint.
3. Disable JavaScript and confirm the page is still readable, even if the toggle is unavailable.
4. Navigate into dialogs, menus, popovers and other portals; confirm they inherit the theme.
5. Check every semantic pair for contrast and every focus ring on both surfaces.
6. Run the project's visual tests for both themes, with animations disabled.
7. Test a scoped brand, a nested brand region and a page with no brand override.
8. Confirm the toggle has an accessible name, exposes the current state and works by keyboard.

## Sources

- shadcn/ui, *Dark Mode: Next.js*, accessed 2026-12-07. <https://ui.shadcn.com/docs/dark-mode/next>
- shadcn/ui, *Theming*, accessed 2026-12-07. <https://ui.shadcn.com/docs/theming>
- shadcn/ui, *components.json*, accessed 2026-12-07. <https://ui.shadcn.com/docs/components-json>
- Tailwind Labs, *Dark mode*, accessed 2026-12-07. <https://tailwindcss.com/docs/dark-mode>
- Tailwind Labs, *Theme variables*, accessed 2026-12-07. <https://tailwindcss.com/docs/theme>
- W3C, *WCAG 2.2*, Recommendation 12 December 2024: SC 1.4.3, 1.4.11, 2.3.3; accessed 2026-12-07. <https://www.w3.org/TR/WCAG22/>
