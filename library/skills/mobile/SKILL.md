---
name: mobile
version: "1.0.0"
idempotent: false
description: Use when the project is a mobile app built with React Native, Expo, or Flutter. Covers navigation, native permissions, offline behavior, and store-release constraints. Never deploys or submits a build.
---

# mobile

Use when the project is a mobile app built with React Native, Expo, or Flutter. Covers navigation, native permissions, offline behavior, and store-release constraints. Never deploys or submits a build.

## Steps

1. Detect the mobile framework and build system.
2. Follow the existing navigation, state, and styling patterns.
3. Check permissions, deep links, offline and error states.
4. Run the local checks the project provides.
5. Stop before any store submission or signing action.

## Rules

- Never submit to a store, sign with a production key, or run a release deploy.
- Do not add a native dependency without approval.
- Test on the smallest supported screen and both themes.
- Keep platform-specific code isolated.

## Finish

```yaml
agent: mobile
job: mobile task
status: complete
artifacts: []
findings: []
decisions_owed: []
next: orchestrator
```
