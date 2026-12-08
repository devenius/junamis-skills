# Projects and authentication

## Project model

A project is a named configuration of `use` options plus optional selection and ordering. Common patterns:

```ts
projects: [
  { name: 'setup', testMatch: /.*\.setup\.ts/ },
  {
    name: 'chromium',
    use: { ...devices['Desktop Chrome'], storageState: 'playwright/.auth/user.json' },
    dependencies: ['setup'],
  },
  {
    name: 'mobile-safari',
    use: { ...devices['iPhone 13'] },
    dependencies: ['setup'],
  },
]
```

- `dependencies` run the setup project first and make its failure distinct.
- `teardown` removes resources after dependent projects finish.
- `grep`/`grepInvert` can limit a project to tagged tests.
- `metadata` carries environment or owner information for reporters.
- `snapshotDir`/`snapshotPathTemplate` keep baselines separated per project when one baseline cannot serve all browsers.

Device descriptor names come from the installed release. Confirm they exist; do not copy a name from an old blog.

## Why a matrix

| Project dimension | Justify it with | Cheap default |
|---|---|---|
| Chromium | Most users, fast feedback | Always |
| Firefox | Engine-specific CSS or JS behavior | Scheduled or release |
| WebKit | Safari/iOS risk | Scheduled or release |
| Mobile device | Touch, viewport, user agent | A few representative devices |
| Role | Permissions and denial paths | Setup project per role |
| Environment | Deployment-specific config | One per CI job |

A full Cartesian product is rarely justified. Split "fast feedback" from "release confidence".

## Authentication with a setup project

The official pattern:

1. A setup test logs in and saves state:
   ```ts
   // auth.setup.ts
   import { test as setup, expect } from '@playwright/test';
   const authFile = 'playwright/.auth/user.json';
   setup('authenticate', async ({ page }) => {
     await page.goto('/login');
     await page.getByLabel('Email').fill(process.env.TEST_USER!);
     await page.getByLabel('Password').fill(process.env.TEST_PASS!);
     await page.getByRole('button', { name: 'Sign in' }).click();
     await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
     await page.context().storageState({ path: authFile });
   });
   ```
2. Consumer projects set `storageState: authFile` and depend on setup.

Prefer an API login when the UI login is not itself the subject; it is faster and less brittle. Keep at least one UI login test if login is a risk.

## Per-role state

- One file per role and environment: `playwright/.auth/admin.json`, `member.json`.
- Never share one mutable account across all workers; tests that change profile or permissions collide.
- If the app mutates the account during a test, create per-worker users instead of reusing one session.
- Cross-tenant denial needs a second tenant, not a second cookie on the same user.

## Expiry and refresh

State is a snapshot. Sessions expire, tokens refresh, and servers rotate secrets. Symptoms: a redirect to login mid-test, 401s, or passing locally and failing after a delay. Mitigations: short-lived setup that runs immediately before consumers, a freshness check, API token injection, or per-worker re-login. Record the session lifetime so the team knows the failure mode.

## Storage state contents

`storageState` includes cookies and origin storage (localStorage, sessionStorage per origin, IndexedDB where supported). It does not include everything (for example some credential or cache stores, though newer versions add more). If the app depends on a store that is not captured, the test logs in again or seeds it explicitly.

## Secret hygiene

- Add the auth directory to `.gitignore`.
- Do not upload state files as CI artifacts.
- Use CI secret storage for credentials.
- Rotate test accounts and revoke leaked sessions.
- Never point authenticated tests at production with a real admin account.

## Emulation per project

Pin `timezoneId`, `locale`, `viewport`, `colorScheme`, `reducedMotion`, `permissions` and `geolocation` when assertions depend on them. Keep local and CI identical where it matters. See `playwright-setup` for the option list.
