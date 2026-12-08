# Decision guide: choosing and migrating Flutter state

## Questions in order

1. **How long must the value live?** One frame/widget → local. One route → local or route-scoped. Across routes → above the router. Across restarts → persistence or restoration.
2. **Who needs to read it?** One widget → local. A subtree → inherited/provider. The whole app → app-scoped provider.
3. **Who mutates it?** One widget → `setState`. Many → a notifier/model with a single mutator.
4. **Is it async?** Use `FutureBuilder`/`StreamBuilder` or `AsyncValue` rather than manual booleans.
5. **What already exists?** Prefer the established pattern unless it is the cause of the bug.

## Default recommendations

| Situation | Default | Alternative |
|---|---|---|
| Toggle, tab index, animation, text field | `setState` / controller | `ValueNotifier` |
| One shared counter or filter | `ValueNotifier` + builder | provider |
| Small app, simple sharing | `provider` | `InheritedWidget` |
| Medium/large app, testability | `flutter_riverpod` | provider |
| Complex event flows, team convention | `flutter_bloc`/`Cubit` | Riverpod |
| Async fetch result | `FutureBuilder` / `StreamBuilder` | `AsyncValue` |

These are defaults, not laws. A justified deviation is fine; an unjustified second pattern is not.

## When a library is unnecessary

- One widget or route reads and writes the value.
- The value is already an async snapshot consumed once.
- The app already has a working pattern and the new one would only coexist.
- The real bug is a key, a misplaced provider, or an unguarded `setState`, not a missing library.

Adding a library is justified when it removes real duplication, enables test overrides, or enforces one-way data flow across many widgets. It is not justified to "modernize" a screen.

## Migration

1. **Map** every reader and writer of the old state.
2. **Choose one feature** as the slice.
3. **Introduce the new owner** above the consumers; keep the old API as a thin adapter if needed.
4. **Delete the old copy** in the same change so two sources of truth never coexist.
5. **Test** each state transition.
6. **Repeat**; do not leave a half-migrated screen.

## Red flags

- Two widgets keep the same list and drift.
- A `GlobalKey` or singleton is used to reach state.
- `setState` is called from a child to update a parent's copy.
- A provider is created inside `build`.
- The state object holds a `BuildContext` or a `StreamSubscription` it never cancels.
- A new dependency appears without a migration plan for existing code.
