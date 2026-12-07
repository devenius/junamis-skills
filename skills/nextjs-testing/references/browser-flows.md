# Deterministic Next.js browser flows

## When to load this reference

Load when writing Playwright coverage for sign-in, navigation, streaming, hydration, error boundaries, redirects, permission-denied paths or multi-tenant isolation, and when a browser suite is flaky around Next.js behaviour. It assumes the layer map has already placed the case in the browser.

## 1. Run against the production build

Development mode hides prerendering, production caching and some hydration differences.

```ts
// playwright.config.ts
import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  retries: process.env.CI ? 2 : 0,
  use: {
    baseURL: "http://127.0.0.1:3000",
    trace: "on-first-retry",
    video: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  webServer: {
    command: "pnpm build && pnpm start",
    url: "http://127.0.0.1:3000",
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
  projects: [
    { name: "setup", testMatch: /auth\.setup\.ts/ },
    { name: "chromium", use: { ...devices["Desktop Chrome"], storageState: "playwright/.auth/user.json" }, dependencies: ["setup"] },
  ],
});
```

`reuseExistingServer` must not hide a stale build locally; confirm the server is running the code under test.

## 2. Authentication with storage state

```ts
// e2e/auth.setup.ts
setup("authenticate", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel(/email/i).fill("owner@example.test");
  await page.getByLabel(/password/i).fill(process.env.TEST_PASSWORD!);
  await page.getByRole("button", { name: /sign in/i }).click();
  await expect(page.getByRole("heading", { name: /dashboard/i })).toBeVisible();
  await page.context().storageState({ path: "playwright/.auth/user.json" });
});
```

- Create sessions through the real sign-in path or a documented test-only signer. A hand-forged cookie bypasses the verifier you need to test.
- Keep one storage state per role and tenant. Use separate projects or explicit contexts; do not edit cookies mid-spec unless the test is about cookie mutation.
- Include one unauthenticated project that asserts the redirect and one forbidden project that asserts the deny page.
- Never commit real credentials. Use ephemeral test identities and CI secrets.

## 3. Navigation and locators

- Prefer role, label and visible text over CSS selectors. A missing role is an accessibility defect; fix it rather than adding a test ID.
- Use `await expect(locator)` web-first assertions. They retry until the condition or timeout.
- Do not use `waitForTimeout`. Do not use `networkidle` as a readiness signal; streaming and background requests can keep the network busy or settle unpredictably.
- For a navigation that changes the URL, assert `toHaveURL` and the destination content, not only that the click resolved.
- With Cache Components, previous routes can remain in the DOM after navigation. Scope locators or use visibility-aware assertions so hidden routes do not create duplicate matches.

## 4. Streaming and Suspense

```ts
test("streams the dashboard", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(page.getByRole("heading", { name: /dashboard/i })).toBeVisible();
  await expect(page.getByRole("status", { name: /loading/i })).toBeVisible();
  await expect(page.getByRole("table", { name: /recent invoices/i })).toBeVisible();
  await expect(page.getByRole("status", { name: /loading/i })).toBeHidden();
});
```

- The shell should be usable before slow data arrives. Assert the heading and primary navigation first.
- Assert the loading boundary only when it is observable and part of the contract. A boundary that flashes for one frame should not be a timing assertion.
- Assert the final content by role or text, then confirm the loading indicator is gone.
- Test one slow resource and one failing resource. A page that only works when every stream succeeds is unfinished.
- `instant()` from `@next/playwright` can pause navigation and assert the immediate shell with Cache Components. It is experimental, works in `next dev`, and needs `experimental.exposeTestingApiInProductionBuild` for a production build/test server (keep that flag off user-facing production). Use it only on a verified version and keep standard assertions as the fallback.

## 5. Hydration and interactivity

- Attach `console` and `pageerror` listeners before navigation, collect errors, and filter for hydration messages at the end.
- A hydration warning is a defect, not noise. Fail the spec on hydration errors and on a control that renders but does not respond.
- Assert that a representative control actually works after the HTML arrives; server-rendered markup can look correct while its handler is not attached.
- Ignore only known third-party noise, with a comment and an owner. Do not filter all console errors.
- Test a slow connection or CPU throttle only when the product promises it; keep the default run fast.

## 6. Errors, not-found and redirects

| Scenario | Assertion |
|---|---|
| Route error boundary | Trigger the failure, assert the boundary message, retry or recovery control |
| Global error | Assert the document-level fallback and that navigation still works |
| Missing record | 404 status, not-found page, no internal details |
| Unauthorized | Redirect to sign-in with a return path, or a 401 page |
| Forbidden | Permission-denied page, no protected data in the DOM |
| Server action failure | Visible error, form state preserved, no silent success |
| Redirect after save | Final URL, success message and updated data |
| Back/forward | Correct content and scroll/focus behaviour |

For a 404, assert both the response status and the visible page. A client-side not-found boundary can render without the HTTP status the product expects.

## 7. Multi-tenant and role isolation

```ts
test("tenant A cannot open tenant B invoice", async ({ browser }) => {
  const context = await browser.newContext({ storageState: "playwright/.auth/tenant-a.json" });
  const page = await context.newPage();

  await page.goto("/invoices/inv-tenant-b");
  await expect(page.getByRole("heading", { name: /not found|forbidden/i })).toBeVisible();
  await expect(page.getByText(/tenant b confidential/i)).toHaveCount(0);
  await context.close();
});
```

- Use two real sessions with different tenant claims. Do not simulate a tenant by changing a query parameter.
- Assert the denial page or status and the absence of the protected value.
- Repeat the critical isolation case against the action or handler directly; the browser test proves the route, not every entry point.

## 8. Accessibility in the journey

- Tab through the primary path, activate controls with keyboard, and assert focus after navigation and after dialog open/close.
- Assert accessible names for navigation, forms, tables and errors. Run axe after the meaningful state renders, as a supplement to manual keyboard checks.
- Check reduced motion when smooth scrolling or transitions are enabled. Next.js 16 no longer overrides global `scroll-behavior` during navigation.

## 9. Flake control

| Symptom | Fix |
|---|---|
| Fixed sleep | Replace with a locator, URL or response assertion |
| `networkidle` wait | Wait for visible content or a specific response |
| Duplicate locator matches | Scope to the visible region or use a more specific role/name |
| Streaming assertion races | Assert shell, then final content; do not assert a one-frame boundary |
| Auth state leaks | Fresh context per role; do not mutate the shared storage state |
| Cache contamination | Use a unique tenant or reset the cache; add explicit cold/warm cases |
| Production-only failure | Run against `build` and `start`, not dev mode |

Capture traces on first retry and keep them as CI artefacts. Quarantine with an owner and a date; do not delete a flaky security journey.

## 10. Completion checklist

- [ ] Suite runs against a production build.
- [ ] Auth uses real sessions and separate role/tenant states.
- [ ] Navigation, streaming, hydration, error, 404 and redirect paths are covered where they exist.
- [ ] Assertions are web-first; no fixed sleeps or blanket `networkidle`.
- [ ] Console and page errors are captured, and hydration warnings fail the spec.
- [ ] Cross-tenant denial asserts both the denial and the absence of protected data.
- [ ] Keyboard and focus checks are recorded.
- [ ] Traces are retained on failure and flaky specs have an owner.
- [ ] The version-gated `instant()` helper is used only where supported, with a standard fallback.

## Sources

- Next.js, *How to set up Playwright with Next.js* (page last updated 2026-12-02; build/start, CI, Cache Components, `instant()`; checked 2026-12-07): https://nextjs.org/docs/app/guides/testing/playwright
- Playwright, *Best Practices* (checked 2026-12-07): https://playwright.dev/docs/best-practices
- Playwright, *Authentication* (checked 2026-12-07): https://playwright.dev/docs/auth
- Playwright, *Trace viewer* (checked 2026-12-07): https://playwright.dev/docs/trace-viewer
- Next.js, *Authentication* (page last updated 2026-12-03; checked 2026-12-07): https://nextjs.org/docs/app/guides/authentication
- Next.js, *Testing* (page last updated 2026-02-03; checked 2026-12-07): https://nextjs.org/docs/app/guides/testing
