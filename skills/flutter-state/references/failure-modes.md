# Flutter state failure modes

| Symptom | Likely cause | Recovery |
|---|---|---|
| UI does not update | Mutated a list/object in place and passed the same reference; no notify | Create a new value (`[...items, x]`) and call `setState`/`notifyListeners`/`emit`. |
| Rebuilds every frame | `watch`/`Provider.of` on a value that changes each build; notify during build | Move mutation to callbacks; use `select`, `Selector`, `BlocSelector` or `buildWhen`. |
| `setState() called after dispose()` | Async callback after the widget left the tree | Check `mounted` after `await`; cancel timers/subscriptions in `dispose`. |
| State lost on navigation | Owner is inside the popped route | Lift the owner above the route or use a route-aware scope. |
| State lost on hot restart | Only in-memory | Persist or use `RestorationMixin` for the values that must survive. |
| `ProviderNotFoundException` | Consumer is above the provider, or in another route subtree | Move the provider above the consumer; check the `context` used. |
| Two values disagree | Duplicate source of truth | Choose one owner; derive the other. |
| `FutureBuilder` refetches forever | `future: fetch()` created in `build` | Create the future in `initState` or a provider. |
| Memory grows | Notifier, controller, subscription or bloc never disposed | Dispose in `dispose`; close blocs; cancel streams. |
| Stale data after logout | App-scoped state retained across session | Clear or recreate providers on logout. |
| Sensitive data in logs | Printing state objects or tokens | Remove logs; redact; rotate exposed secrets. |
| Test flakiness | Real network/timers in widget tests | Override providers, use `fakeAsync`/`pump`, inject fakes. |
| Half-migrated codebase | Two patterns for one value | Finish one feature at a time; delete the old copy. |

## Reporting

- If the state model cannot be mapped, say so and stop before replacing it.
- If a test needs a device or plugin that is unavailable, mark the work incomplete rather than claiming a pass.
- Never describe a migration as complete while both owners still exist.
