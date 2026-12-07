# Customization failure modes

## When to load this reference

Load when a token, variant, wrapper, theme or brand change does not render as intended, affects unrelated screens, breaks in dark mode, or disappears after a registry install. Start with the symptom, then use the diagnostic sequence to separate CSS, class generation, component API and upgrade causes.

## Diagnostic sequence

1. **Confirm the file is wired.** Is the CSS entry the one named by `components.json` `tailwind.css`, and is it imported by the app?
2. **Confirm the class exists.** Inspect the built stylesheet or computed styles. A class can be present in source but absent from generated CSS if Tailwind did not detect it.
3. **Confirm the value resolves.** Inspect `var(--token)` in the browser. A missing token can fall back to inherited or initial values without an error.
4. **Confirm the selector applies.** Check the root class or data attribute against `@custom-variant dark`.
5. **Confirm the component uses the token.** A copied component may still contain a raw palette class or a local override.
6. **Confirm the layer wins.** Check specificity, import order and `cn` merge order. A later utility does not automatically win.
7. **Confirm the baseline.** Compare with the registry version and git history. The difference may be a local edit, not the new change.

## Failure table

| Symptom | Likely cause | Recovery | Prevention |
|---|---|---|---|
| `bg-primary` renders transparent | `--primary` missing in the active scope | Define it in `:root` and `.dark`; inspect computed value | Review `:root`, `.dark` and `@theme inline` together |
| Token works in light, invisible in dark | Only a light value defined, or a foreground pair not overridden | Add the dark value and check the pair | Treat every token as a pair across themes |
| Utility class has no effect | Tailwind did not detect a dynamically constructed class | Write complete class names or use a variant map | No string concatenation for class names |
| Caller `className` ignored | Base class merged after the caller, or conflicting utility order | Reorder in `cn`, or use a variant | Test class merging when adding a wrapper |
| Theme changes but component does not | Raw palette class inside the component | Replace with semantic utility; keep raw colors for art | Search copied components for palette utilities |
| Entire app changes unexpectedly | Token reused for an unrelated meaning | Split into a new semantic token | One meaning per token |
| Radius inconsistent | Hardcoded `rounded-[...]` values | Derive from `--radius`; replace local values | Audit radius utilities during review |
| Brand color fails contrast | Brand value mapped directly to text or `primary-foreground` | Adjust the pair; measure both themes | Brand review before token mapping |
| Dark mode never activates | Attribute and `@custom-variant` selector mismatch | Align `.dark` or data attribute | Document the activation mechanism |
| Flash before dark applies | Theme resolved after paint | Bootstrap in head or render class on server | Test with a stored dark preference |
| Theme toggle announces nothing | Icon-only button with no name or state | Add an accessible name and current state | Keyboard and screen-reader check |
| Portal ignores theme | Portal mounted outside the themed root | Keep theme on `html` or theme the portal root | Test dialogs/menus, not just the page |
| Local variant disappears | Later `shadcn add --overwrite` replaced the file | Restore from git; reapply or move to wrapper/token | Treat copied files as owned; review registry diffs |
| Wrapper breaks keyboard use | Wrapper replaced the primitive or dropped props/refs | Delegate to the primitive and forward props | Wrapper test with keyboard and role queries |
| `asChild` click does nothing | Child does not merge handlers/refs | Use a compatible child or the primitive directly | Verify semantics, refs and events |
| Preset applies a large unexpected diff | Theme preset changes tokens, fonts and components | Apply on a branch, review file by file, keep or revert | Never apply a preset directly on a release branch |
| Hydration warning on `html` | Theme class differs between server and client | Resolve theme consistently; suppress warning only where intentional | Test SSR output with both preferences |

## When the change cannot be verified

Stop and report rather than guessing when:

- the target browser or dark mode cannot be exercised;
- the installed Tailwind major or shadcn base is unknown;
- the component's upstream version cannot be compared;
- a brand palette is unapproved or contrast is unresolved;
- the CSS entry is generated or controlled by a build system you cannot inspect.

State the exact file, token, selector, versions and what was observed. A visual claim without a rendering is not evidence.

## Rollback

Customization should be reversible with a small diff:

- keep token and variant changes in separate commits where practical;
- record the before/after values of changed tokens;
- keep the upstream file or commit reference for copied components;
- use a wrapper for product behavior so a reinstall does not erase it;
- revert the commit and rebuild before attempting a second fix.

If a theme preset or migration wrote many files, do not hand-repair them one by one on a shared branch. Revert the whole operation and reapply the reviewed subset.

## Sources

- shadcn/ui, *Theming*, accessed 2026-12-07. <https://ui.shadcn.com/docs/theming>
- shadcn/ui, *components.json*, accessed 2026-12-07. <https://ui.shadcn.com/docs/components-json>
- shadcn/ui, *CLI*, accessed 2026-12-07. <https://ui.shadcn.com/docs/cli>
- shadcn/ui, *Dark Mode: Next.js*, accessed 2026-12-07. <https://ui.shadcn.com/docs/dark-mode/next>
- Tailwind Labs, *Theme variables*, accessed 2026-12-07. <https://tailwindcss.com/docs/theme>
- Tailwind Labs, *Dark mode*, accessed 2026-12-07. <https://tailwindcss.com/docs/dark-mode>
