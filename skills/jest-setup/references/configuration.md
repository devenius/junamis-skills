# Jest configuration: precedence, environment, resolution, setup

## Precedence

`--config` > `jest.config.*` > `package.json#jest` > preset defaults > built-ins. `npx jest --showConfig` prints the merged result and the source files. Always start there.

## Environment

```
testEnvironment: 'node',        // default
// or
testEnvironment: 'jsdom',
testEnvironmentOptions: { url: 'http://localhost' },
```

- `jsdom` is a separate package (`jest-environment-jsdom`) since Jest 28. If it is missing you get a clear "cannot find module" error.
- Set it per `projects` entry in a monorepo instead of making jsdom global.
- Per-file override with a docblock: `/** @jest-environment jsdom */` at the top of a file.
- jsdom has no layout engine; visibility and geometry assertions are unreliable. Use a browser runner for those.

## Resolution

```
moduleNameMapper: {
  '^@/(.*)$': '<rootDir>/src/$1',
  '\\.(css|scss)$': 'identity-obj-proxy',
  '\\.(png|jpg)$': '<rootDir>/test/fileMock.js',
},
moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx', 'json', 'node'],
moduleDirectories: ['node_modules', '<rootDir>'],
```

- Patterns run in definition order; put the most specific first.
- A mapping without `^$` anchors matches substrings (`relay` also matches `react-relay`).
- Mapped modules are unmocked by default.
- `tsconfig` `paths` are not applied automatically; mirror them here.

## Runners and test discovery

`testMatch` / `testRegex` choose files; `testPathIgnorePatterns` excludes. `npx jest --listTests` confirms. A test not collected is not failing.

## Setup layering

| File | Runs | Use for |
|---|---|---|
| `setupFiles` | Before the test framework | polyfills, env defaults, global stubs |
| `setupFilesAfterEnv` | After the framework is installed | custom matchers, `beforeEach` cleanup |
| `globalSetup` | Once per run, separate process | provisioning a server or database |
| `globalTeardown` | Once per run after tests | closing what setup opened |

Globals created in `globalSetup` are visible only to `globalTeardown`, not to tests. Do not rely on them in specs.

## Projects

```
projects: [
  { displayName: 'unit', testEnvironment: 'node', testMatch: ['<rootDir>/src/**/*.test.ts'] },
  { displayName: 'ui', testEnvironment: 'jsdom', testMatch: ['<rootDir>/ui/**/*.test.tsx'] },
]
```

Run one with `npx jest --selectProjects ui`. Root-only options (`maxWorkers`, `coverageThreshold`, `reporters`, `bail`) must be at the root.

## Inspecting rather than guessing

```
npx jest --showConfig
npx jest --listTests
npx jest --debug
```

Use these before editing. A filename is not evidence that a file loaded.
