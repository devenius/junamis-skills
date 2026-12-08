# Configuration and addons

Storybook configuration lives in `.storybook/`. Treat it as executable application code: it is imported by the CLI, the dev server and the build.

## main.ts|js

```ts
import { defineMain } from '@storybook/react-vite/node';

export default defineMain({
  framework: '@storybook/react-vite',
  stories: ['../src/**/*.mdx', '../src/**/*.stories.@(js|jsx|mjs|ts|tsx)'],
  addons: ['@storybook/addon-docs', '@storybook/addon-a11y'],
  staticDirs: ['../public'],
  docs: { defaultName: 'Documentation' },
  features: {},
  refs: {},
});
```

Key fields:

| Field | Meaning |
|---|---|
| `framework` | Renderer plus builder integration; required |
| `stories` | Globs, directories or configuration objects; required |
| `addons` | Addon package list |
| `staticDirs` | Files served at the root (fonts, images, mock service worker) |
| `docs` | Docs page defaults |
| `features` | Feature flags; version-dependent |
| `refs` | Composed Storybooks |
| `typescript` | Type checking options |
| `core` | Core behavior such as telemetry |
| `build` | Build optimizations, including test mode |
| `viteFinal` / `webpackFinal` | Builder escape hatches |

`main` must be valid ESM: `import`, no `require`, no `__dirname` or `__filename`.

## preview.ts|js

```ts
import { definePreview } from '@storybook/react-vite';
import addonA11y from '@storybook/addon-a11y';

export default definePreview({
  addons: [addonA11y()],
  decorators: [],
  parameters: {},
  globalTypes: {},
  async beforeEach() {},
});
```

Use it for global CSS, providers, parameters, globals and lifecycle hooks. Keep story-specific configuration in the story.

## manager.ts|js

Manager-side UI customization: theme, sidebar options, brand. It does not affect rendered stories.

## Addons

- UI addons extend the manager or panel (Controls, Docs, Accessibility, Visual tests).
- Preset addons integrate build/test technology (framework presets, Vitest).
- Install with the CLI (`storybook add <package>`) so configuration and dependencies are updated together; manual installs drift.
- Addon and core majors must be compatible. Mixed majors commonly produce missing panels or unknown options.
- Read each addon's own versioned docs for parameter names.

Common addons at the check date: `@storybook/addon-docs`, `@storybook/addon-a11y`, `@storybook/addon-vitest`, `@chromatic-com/storybook`.

## Builders

- Vite is the usual choice and is required by the Vitest addon.
- Webpack 5 is the fallback when no builder is specified; Angular and Next.js have their own packages.
- Rspack/Rsbuild is available for webpack-compatible setups.
- Prefer the framework package that matches the app. Builder overrides are a last resort and should be commented.

## Version alignment

Keep `storybook`, the framework package and addons in compatible ranges, resolved by one lockfile. After an upgrade:

1. Read the migration notes for the major.
2. Run the official upgrade/automigrate command.
3. Reconcile `main` and `preview` with the new shape.
4. Run the dev server, build and test suite.
5. Review generated config rather than accepting it blindly.

## Environment variables

Use `env` in `main` or the framework's environment support; never inline secrets. Remember the preview bundle is public in a published build.
