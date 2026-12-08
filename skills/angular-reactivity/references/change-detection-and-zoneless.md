# Change detection and zoneless

Load this for update-timing bugs, OnPush puzzles or a zoneless migration.

## What marks a view dirty

| Trigger | zone.js | Zoneless |
|---|---|---|
| Template event handler | yes | yes |
| Input reference change | yes | yes |
| Async pipe emission | yes | yes |
| Signal read in template changes | yes | yes |
| Patched async API (timers, XHR, promise) | yes | no |
| Third-party callback outside Angular | usually | no |
| Manual DOM listener updating a field | usually | no |
| In-place mutation | no | no |
| `markForCheck` | yes | yes |

The last row of the "no" cases is the common bug: mutation is invisible in both modes.

## OnPush debugging

1. Confirm the component's strategy.
2. Confirm the mode (zone or zoneless).
3. Identify the changed value and how it reaches the template: input, signal, observable, event, service mutation.
4. Check whether the reference changed or the object was mutated.
5. Check whether the template actually reads the reactive value.
6. Only then consider `markForCheck`, and state why.

## Zoneless migration inventory

Before migrating:

- Record the installed major and whether zoneless is stable there.
- List code that depends on zone.js: third-party callbacks, raw DOM events, `setTimeout` that updates the view, jQuery-style plugins, chart libraries.
- List tests that use `fakeAsync`/`tick` and plan their replacement.
- List SSR and hydration behavior.

Migration steps:

1. Convert local state to signals or async pipe.
2. Wrap third-party callbacks so they notify Angular.
3. Replace hidden zone-dependent updates.
4. Enable the zoneless provider in a branch.
5. Run unit, integration and SSR tests in the new mode.
6. Remove zone.js only when the inventory is clean.

Keep the old provider until the migration is proven; make it reversible.

## SSR and hydration

- Server render must complete: no never-ending subscriptions or timers.
- Initial values must be deterministic so client markup matches.
- Browser-only work goes behind `isPlatformBrowser` or a render hook.
- Transfer state avoids a duplicate request.
- Hydration mismatches often come from random ids, dates, locale formatting or client-only branches.

## Testing reactivity

- `TestBed` with the real providers.
- `fakeAsync`/`tick` where zone-based; explicit signal/effect flush where zoneless.
- Marble tests only when the project already uses them.
- Assert no update after `destroy`.
- Assert cancellation with out-of-order emissions.

## Version notes

Signal-based change detection, zoneless providers and render hooks were added across recent majors under different names and stability levels. Confirm the provider and API names for the installed major in the official docs; do not copy names from a newer major.
