# Selecting Tauri children and cross-domain skills

The Tauri family has three children. They are independently selectable; loading all of them because the repository is a Tauri app is an anti-pattern.

## Decision table

| Evidence in the task | Primary skill | Add only if needed |
|---|---|---|
| Command signature, `invoke` arguments, return/error types, async command, channel | `tauri-architecture` | `rust-async` for runtime semantics |
| Managed state, `Mutex` choice, state lifetime across commands | `tauri-architecture` | `rust-language` for ownership |
| Events (`emit`, `emit_to`, `listen`, `once`, `unlisten`) or event ordering | `tauri-architecture` | `frontend-state` for the UI side |
| Plugins, windows, menus, tray setup | `tauri-architecture` | `tauri-security` for the plugin's permissions |
| Capability file, permission identifier, allow/deny scope | `tauri-security` | `tauri-architecture` for the command itself |
| CSP, `connect-src`, remote URL access, asset protocol scope | `tauri-security` | `frontend-security` |
| IPC argument validation, path traversal, shell injection | `tauri-security` | `security-secure-design` |
| Updater public key, signature verification, downgrade policy | `tauri-security` | `tauri-release` for artifacts |
| Bundle targets, icons, identifier, installer format | `tauri-release` | `devops-release` |
| Code signing, notarization, SmartScreen | `tauri-release` | `security-secrets` for key custody |
| CI matrix, cross-compilation, reproducible artifacts | `tauri-release` | `devops-ci-cd` |
| WebDriver, mock runtime, platform smoke tests | `tauri-release` | `testing-*` |
| Ownership, lifetimes, traits, error enums in Rust | `rust-language` | `tauri-architecture` only if IPC shapes it |
| Cargo features, MSRV, clippy, cross target | `rust-tooling` | `tauri-release` for the app artifact |
| React/Vue/Svelte component, route, form, accessibility | `frontend-*` | `tauri-architecture` only if IPC is involved |
| Container, runner, deployment environment | `devops-*` | `tauri-release` for the bundle |

## Rules

1. **One primary child.** Pick the child that owns the outcome. Add a second only when the task genuinely crosses a boundary, and say which part belongs to each.
2. **Cross-domain skills are not children.** `rust` and `frontend` describe the two halves of the app; they do not replace Tauri-specific guidance about IPC, capabilities or bundling.
3. **Do not duplicate generic guidance.** Link to the smallest adjacent skill instead of restating language, testing or security fundamentals.
4. **Family links are advisory.** `tauri` links to its children and to `rust`, `frontend` and `security`, but nothing loads recursively.
5. **If a named skill is absent,** apply the family method, state which specialist guidance is missing, and do not present the fallback as equivalent.

## Mixed requests

A request such as "the updater fails after we added a new command" spans:

- `tauri-security`: updater trust and the command's permission;
- `tauri-architecture`: command registration and error propagation;
- `tauri-release`: updater artifacts and signing.

Name all three, then bound the first change to the one that can be verified. A common order is: reproduce with the bundled app, inspect capability and updater config, fix the narrowest cause, rebuild the real artifact.
