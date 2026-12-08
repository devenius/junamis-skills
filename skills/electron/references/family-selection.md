# Family selection

The `electron` family is an entry point, not a container to load wholesale. Pick the smallest set of children that covers the actual concern.

## Selection table

| Signal in the task | Load | Why |
|---|---|---|
| "Where should this code live?", IPC shape, preload API design, window lifecycle, updater architecture | `electron-architecture` | The concern is the contract between processes. |
| "Is this safe?", `contextIsolation`, sandbox, CSP, navigation, permissions, IPC validation, dependency hardening | `electron-security` | The concern is the trust boundary. |
| "How do we ship it?", Forge/Builder, makers, signing, notarization, channels, auto-update, smoke tests | `electron-release` | The concern is the artifact and its delivery. |
| Mixed or unclassified | this family | Discover first, then select. |

Never require all three. A task that touches one concern loads one child.

## Cross-domain routing

| Concern | Route to | Electron family keeps |
|---|---|---|
| Layout, components, accessibility, forms, design system | `frontend`, `frontend-*` | The shell that hosts the UI |
| Streams, workers, filesystem, child processes, module resolution in main | `nodejs` | The Electron process boundary |
| Syntax, modules, types, preload type declarations | `javascript`, `typescript` | Electron-specific API typing |
| Threat modeling, authorization, untrusted input policy | `security` | Electron defaults and API surface |
| Credentials, certificates, signing keys, token storage | `security-secrets` | Where Electron reads them |
| CI matrices, artifact storage, release automation | `devops-ci-cd`, `github-actions-workflows`, `devops-deployment` | What the artifact is |
| Test strategy, Playwright/WebdriverIO harness design | `testing`, `testing-end-to-end` | Electron launch configuration |
| Profiling method, budgets | `performance` | What is Electron-specific about the cost |

## Sequencing

1. Bound the task to one process and one concern.
2. Load the matching child; add one cross-domain skill only if the task truly crosses it.
3. If the task later reveals a second concern, return to this table rather than loading every sibling.

## Anti-patterns

- Loading architecture, security and release "just in case".
- Copying generic frontend or Node guidance into an Electron skill.
- Treating `related` as a transitive dependency.
- Using the family to avoid deciding which concern owns the work.
