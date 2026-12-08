# Failure modes

Load when architecture work is stuck, tests are hard to write, or concurrency diagnostics are being silenced.

| Symptom | Likely cause | Diagnostic | Recovery |
|---|---|---|---|
| View contains networking or database code | No model layer or a shortcut | `rg -n "URLSession|ModelContext|NSPersistentContainer" --glob "*.swift"` in view files | Extract a model/service, inject a protocol, move the effect. |
| Same data shown twice with different values | Two owners of one truth | Trace each property to its writer | Choose one owner; derive the other. |
| Change to one screen redraws the whole app | One giant observable object | Inspect property access and environment scope | Split models by feature; narrow observation. |
| Model is untestable | It constructs concrete dependencies | Look for `URLSession.shared`, `.init()` of services | Inject protocols; add a fake at the seam. |
| Tests only assert mock calls | No contract test | Review test doubles | Add adapter tests and one integration path. |
| `@MainActor` everywhere | Isolation boundary not understood | Count annotations; find synchronous work on main | Isolate UI only; use actors/background for heavy work. |
| `@unchecked Sendable` in the diff | Diagnostic silenced | `rg "@unchecked Sendable"` | Redesign or document the invariant and test it. |
| Actor reentrancy bug | State read before `await`, used after | Inspect awaits inside actor methods | Re-read state after await or compute on a snapshot. |
| Task keeps running after screen closes | Unstructured task with no owner | `rg -n "Task \\{"` in views | Use `.task` or store and cancel. |
| Managed object crashes across tasks | `NSManagedObject`/`@Model` sent across isolation | Crash stack with model type | Pass IDs or value snapshots; re-fetch on the owning context. |
| Migration loses data | Untested schema change | Compare counts before/after on a fixture | Version the schema, write a migration test, back up. |
| Keychain item unavailable after reinstall | Accessibility class or app group mismatch | Entitlements and `kSecAttrAccessible` | Choose the intended accessibility; document reinstall behavior. |
| Third-party architecture framework added mid-task | Pattern chosen before problem | Diff of `Package.resolved`/Podfile | Revert unless the user asked; justify explicitly. |
| Build passes but behavior is wrong | No test at the seam | Coverage of the changed path | Add a failing test first, then fix. |

## Reporting

State which targets are in Swift 5 mode and which are in Swift 6 mode, what was tested, and what needs a device. Never claim a concurrency migration is complete when warnings were merely suppressed.
