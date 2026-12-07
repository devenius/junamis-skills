# Variants, content and arbitrary values

## When to load this reference

Load when classes are missing, source scanning is incomplete, a custom variant or dark mode toggle is required, breakpoints or container queries do not behave, or the team needs a policy for safelists and arbitrary values.

## Responsive variants

v4 breakpoints are mobile-first: an unprefixed utility applies everywhere and a prefixed utility applies at that width and above.

| Variant | Minimum width |
|---|---|
| `sm` | 40rem (640px) |
| `md` | 48rem (768px) |
| `lg` | 64rem (1024px) |
| `xl` | 80rem (1280px) |
| `2xl` | 96rem (1536px) |

```html
<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3"></div>
<div class="md:max-lg:flex"></div>
<div class="max-[600px]:bg-sky-300 min-[320px]:text-center"></div>
```

- `max-md:` means below `md`. Stacking a breakpoint with a max variant targets a range.
- Customize with `--breakpoint-*`. Use the same unit as the defaults or generated variants may sort unexpectedly.
- Remove a breakpoint with `--breakpoint-2xl: initial`; remove all with `--breakpoint-*: initial`.

## Container queries

Mark the parent, then style descendants by the container's size:

```html
<div class="@container">
  <div class="flex flex-col @md:flex-row">
    <aside class="hidden @lg:block"></aside>
  </div>
</div>
```

| Need | Syntax |
|---|---|
| Inline-size container | `@container` |
| Named inline container | `@container/main` and `@sm/main:*` |
| Max-width query | `@max-md:*` |
| Range | `@sm:@max-md:*` |
| Size container for `cqb`/`cqh` | `@container-size`, optionally named |
| One-off width | `@min-[475px]:*` or `@max-[960px]:*` |
| Container-relative units | `w-[50cqw]`, `h-[50cqb]` inside the right container |

A container variant does nothing if no ancestor declares a container, or if the variant targets a different named container. Default container sizes run from `@3xs` (16rem) to `@7xl` (80rem); add `--container-8xl` to extend them.

## Custom variants

Use `@custom-variant` for a product concept, not to recreate a built-in state:

```css
/* class-based dark mode */
@custom-variant dark (&:where(.dark, .dark *));

/* data-attribute theme */
@custom-variant midnight (&:where([data-theme="midnight"] *));

/* media plus selector */
@custom-variant any-hover {
  @media (any-hover: hover) {
    &:hover {
      @slot;
    }
  }
}
```

```html
<html data-theme="midnight">
  <button class="midnight:bg-black midnight:text-white">Save</button>
</html>
```

Apply a variant inside custom CSS with `@variant`:

```css
.card {
  background: white;
  @variant dark {
    background: black;
  }
  @variant hover:focus {
    outline: 2px solid currentColor;
  }
}
```

Variant stacking is left-to-right in v4, matching CSS nesting. `*:first:pt-0` replaces the v3 order `first:*:pt-0`.

## Content detection

Tailwind scans source files as plain text. It does not execute JavaScript, resolve props or evaluate template expressions.

By default it scans the working tree and skips:

- files in `.gitignore`
- `node_modules`
- binary files such as images, videos and archives
- CSS files
- package-manager lockfiles

Add sources that must be scanned:

```css
@import "tailwindcss";

@source "../node_modules/@acme/ui-lib";
@source "../../packages/shared/src";
@source not "../src/legacy";
```

Set the base when the build runs from a monorepo root:

```css
@import "tailwindcss" source("../app");
```

Disable automatic detection only with a complete list:

```css
@import "tailwindcss" source(none);
@source "../admin";
@source "../shared";
```

Missing entries produce silently missing CSS. Treat the source list as configuration that needs review when folders move.

## Dynamic class names

Broken:

```jsx
<button className={`bg-${color}-600 hover:bg-${color}-500`}>Save</button>
```

Fixed:

```jsx
const colorVariants = {
  blue: "bg-blue-600 hover:bg-blue-500",
  red: "bg-red-600 hover:bg-red-500",
  neutral: "bg-neutral-700 hover:bg-neutral-600",
};

<button className={colorVariants[color]}>Save</button>
```

The same rule applies to server templates, CMS fields, database values and class-name maps split across files. If a class can be assembled at runtime, the scanner cannot see it.

## Safelisting in v4

The v3 `safelist` option is not supported in v4. Use `@source inline()` for classes that genuinely cannot appear literally:

```css
@import "tailwindcss";

@source inline("underline");
@source inline("{hover:,focus:,}underline");
@source inline("{hover:,}bg-red-{50,{100..900..100},950}");
```

Exclude generated classes explicitly:

```css
@source not inline("{hover:,focus:,}bg-red-{50,{100..900..100},950}");
```

Brace expansion is powerful and expensive. Every generated class ships to users; prefer a static map, then a narrow safelist, then a broad range only with a measured output budget.

## Arbitrary values and properties

Arbitrary values are an escape hatch, not a token system:

```html
<div class="top-[117px] lg:top-[344px]"></div>
<div class="bg-[#bada55] text-[22px] before:content-['Festivus']"></div>
<div class="[mask-type:luminance] hover:[mask-type:alpha]"></div>
<div class="grid-cols-[1fr_500px_2fr]"></div>
```

Rules:

- Replace spaces with underscores. Escape an underscore with `\_` when a literal underscore is required.
- Reference a CSS variable with the parentheses shorthand: `fill-(--brand-color)` equals `fill-[var(--brand-color)]`.
- Resolve ambiguity with a type hint: `text-(length:--size)` for font size, `text-(color:--tone)` for color.
- Prefer a theme token when a value repeats. Repeated arbitrary values are unnamed tokens.

## Prefixes and important

```css
@import "tailwindcss" prefix(tw);
```

```html
<div class="tw:flex tw:bg-red-500 tw:hover:bg-red-600/50"></div>
```

In v4 the important marker goes at the end: `flex!`, `bg-red-500!`. The v3 leading `!` still parses for compatibility but is deprecated. Do not introduce it in new code.

## Review checklist

- Every class that must exist is a complete literal string somewhere in a scanned file.
- Every registered source root has at least one class in the compiled CSS.
- Breakpoint units are consistent and ranges use the documented stacking order.
- Container variants have a matching `@container` ancestor.
- Dark mode uses one mechanism across the app and a pre-paint toggle script.
- Safelists and arbitrary values have a stated reason and an output-size check.
- Prefix syntax matches the installed major.

## Sources

- Tailwind CSS, *Detecting classes in source files*, v4.3 documentation: detection, exclusions, `@source`, `source()`, `source(none)`, `@source inline()`. Accessed 2026-12-07.
- Tailwind CSS, *Responsive design*, v4.3 documentation: breakpoints, ranges, custom breakpoints, container queries. Accessed 2026-12-07.
- Tailwind CSS, *Adding custom styles*, v4.3 documentation: arbitrary values, properties, variants, type hints. Accessed 2026-12-07.
- Tailwind CSS, *Functions and directives*, *Dark mode*, *Upgrade guide: Using a prefix / The important modifier / Variant stacking order*, v4.3 documentation. Accessed 2026-12-07.
