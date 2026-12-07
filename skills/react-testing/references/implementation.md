# React testing implementation

## When to load this reference

Load when choosing a test level, writing queries and interactions, setting up providers or network mocks, controlling async, adding accessibility checks, or writing the test report.

## 1. Behavior contract worksheet

Before writing code, fill this in from the component and one real consumer:

| Field | Question |
|---|---|
| Scenario | What route or parent state is active? |
| Initial UI | What does the user see, including labels and loading state? |
| Actions | What can the user click, type, tab to or submit? |
| Success | What appears, moves, closes or is announced? |
| Empty | What appears with no data? |
| Error | What appears on validation, network and authorization failure? |
| Retry | How does the user recover without reloading? |
| Keyboard | Can every action be reached and completed without a pointer? |
| Focus | Where does focus start, move and return? |
| Boundaries | Which providers, router state, network responses and clock values are required? |

A contract that cannot name the visible outcome is not ready for a test.

## 2. Test-level table

| Level | Typical tool | Good for | Not proof of |
|---|---|---|---|
| Pure function/reducer | Runner only | Branching, transforms, validation rules | Rendering, focus, network |
| Hook | `renderHook` from Testing Library | Reusable hook return value, subscriptions, cleanup | Layout or a component contract |
| Component | `render` + `user-event` | Labels, roles, local state, events, inline errors | Routing, app providers, real network |
| Integration | Providers + MSW + router | Data loading, error/retry, provider coordination | Real browser focus, layout, cross-service flow |
| Browser/E2E | Playwright or project runner | Focus traps, clipboard, IME, navigation, visual layout | Fast feedback at unit level |
| SSR/hydration smoke | `renderToString`/`renderToReadableStream` + hydrate | Markup mismatch and initial HTML | Client-only interaction after hydration |

Choose the lowest level that can fail for the reason you care about. Do not duplicate the same behavior at every level.

## 3. Query strategy

Priority:

1. `getByRole(role, { name })` for interactive and landmark elements.
2. `getByLabelText` for form controls.
3. `getByText` for non-interactive visible content.
4. `getByDisplayValue` for filled form values.
5. `getByAltText` for images with meaningful alt text.
6. `getByTestId` only when no stable semantic query exists.

Rules:

- Accessible name matching uses the rendered name. Use a regex for case-insensitive or partial matches, but keep it specific enough to detect duplicate matches.
- `getBy*` throws on zero or multiple matches; `queryBy*` returns `null` or throws on multiple; `findBy*` retries asynchronously.
- Do not query by class, tag, component name or DOM depth. Those are implementation details.
- If a control has no role or name, fix the component. Adding a test ID hides an accessibility defect.
- Scope with `within(dialog)` when the same label appears in multiple regions.

## 4. Interaction recipes

```tsx
const user = userEvent.setup();
render(<LoginForm onSubmit={onSubmit} />);

await user.type(screen.getByLabelText(/email/i), "person@example.test");
await user.type(screen.getByLabelText(/password/i), "not-a-real-secret");
await user.click(screen.getByRole("button", { name: /sign in/i }));

expect(await screen.findByRole("alert")).toHaveTextContent(/invalid credentials/i);
```

- Create the user before render when the helper uses the document, and always await interactions.
- Keyboard: `await user.tab()`, `await user.keyboard("{Enter}")`, `await user.keyboard("{Escape}")`. Assert `toHaveFocus()` on the expected element.
- Pointer: `await user.pointer({ keys: "[MouseLeft]", target: element })` when a low-level pointer sequence matters.
- `fireEvent` is a last resort for an event `user-event` cannot express; add a comment explaining which browser behavior is being simulated.
- Assert visible outcomes and accessible state. Assert callback arguments only at the component's public contract.
- For forms, assert inline error association (`aria-describedby`, `aria-invalid`) and that the first invalid field receives focus when the component promises it.

## 5. Async recipes

### Success and loading

```tsx
render(<Results query="react" />);
expect(screen.getByRole("status")).toHaveTextContent(/loading/i);
expect(await screen.findByRole("list", { name: /results/i })).toBeInTheDocument();
expect(screen.queryByRole("status")).not.toBeInTheDocument();
```

### Error and retry

```tsx
server.use(
  http.get("/api/results", () => HttpResponse.json({ message: "unavailable" }, { status: 503 })),
);
render(<Results query="react" />);
expect(await screen.findByRole("alert")).toHaveTextContent(/try again/i);
await user.click(screen.getByRole("button", { name: /retry/i }));
expect(await screen.findByRole("list", { name: /results/i })).toBeInTheDocument();
```

- `findBy*` is the default async query. Its timeout is 1000 ms in Testing Library v16; configure only with a reason.
- `waitFor` must wrap a specific assertion. Never use it to wait for an arbitrary duration.
- Assert intermediate states only when they are part of the contract. A spinner that flashes for one frame may be unobservable and should not be asserted by timing.
- A rejected request should assert the user-facing message and recovery, not a console error.

### Fake timers

```tsx
vi.useFakeTimers();
const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
render(<SearchBox />);
await user.type(screen.getByRole("searchbox"), "react");
await vi.advanceTimersByTimeAsync(300);
expect(await screen.findByRole("list", { name: /suggestions/i })).toBeInTheDocument();
vi.useRealTimers();
```

- Use fake timers only for debounce, interval, animation scheduling or a clock the component reads.
- Configure the user-event instance to advance the same clock, or interactions will hang.
- Flush pending promises with the runner's act-aware helper before asserting.
- Restore real timers in `finally` or `afterEach`, including when the test fails.
- Do not mix fake timers with unresolved real network promises. Use MSW delays or advance the mock clock consistently.

### Suspense and transitions

- Assert the fallback or pending indicator, then the settled content.
- Keep the triggering control usable; type another character or activate another control while pending.
- Do not wait for CSS animation duration. Assert the committed DOM and any `aria-busy` change.
- For a transition, assert that the old UI remains visible until the new UI is ready, when that is the intended behavior.

## 6. Provider helper

Keep the helper explicit and overridable:

```tsx
type Options = {
  route?: string;
  queryClient?: QueryClient;
  store?: Store;
};

function renderWithProviders(ui: React.ReactNode, options: Options = {}) {
  const queryClient = options.queryClient ?? createTestQueryClient();
  const store = options.store ?? createTestStore();
  return {
    user: userEvent.setup(),
    store,
    ...render(
      <StrictMode>
        <MemoryRouter initialEntries={[options.route ?? "/"]}>
          <ThemeProvider theme={testTheme}>
            <I18nProvider locale="en">
              <QueryClientProvider client={queryClient}>
                <StoreProvider store={store}>{ui}</StoreProvider>
              </QueryClientProvider>
            </I18nProvider>
          </ThemeProvider>
        </MemoryRouter>
      </StrictMode>,
    ),
  };
}
```

- Match the provider order and configuration production uses; a different order can hide or create bugs.
- Accept overrides for the dependency under test; do not force every test through the full app shell.
- Reset the query client, store and any module singleton in `afterEach`.
- Do not enable StrictMode only in tests if production does not use it, and do not remove it to silence a warning. Fix the effect or ref cleanup.
- A provider soup that hides which dependency matters makes failures hard to diagnose. Render the smallest realistic composition.

## 7. Network mocking matrix

| Scenario | Handler shape | Assertion |
|---|---|---|
| Success | `HttpResponse.json(payload)` | Final content and accessible name |
| Empty | `HttpResponse.json({ items: [] })` | Empty-state message, no stale rows |
| Validation error | 400 with field errors | Inline error, `aria-invalid`, focus |
| Auth error | 401/403 | Login or permission message, no protected data |
| Server error | 500/503 | Error message and retry control |
| Timeout/latency | Delayed response | Pending state, then result; no sleep in test |
| Network failure | `HttpResponse.error()` | Recoverable error, retry works |
| Contract check | Handler reads request | Method, path and required body only |

MSW lifecycle:

- `beforeAll`: start the server and make unhandled requests fail.
- `afterEach`: reset handlers and any request assertions.
- `afterAll`: close the server.
- Per test: `server.use(...)` for the scenario; do not mutate shared handler arrays.
- Import paths and handler constructors differ by major. Verify the installed version: v2 examples commonly import from `msw`; the v3 documentation uses `msw/http`. Do not copy an example across majors.

Mock the network, not the data module. A module mock can pass while the real server contract has changed.

## 8. Accessibility checks

```tsx
const { container } = renderWithProviders(<DeleteDialog open onConfirm={onConfirm} />);
const results = await axe(container);
expect(results).toHaveNoViolations();
```

- Run axe after opening the dialog, showing the error and reaching the empty state, not only on first render.
- Axe is a supplement. Assert accessible names, roles, `aria-live` announcements and focus explicitly.
- Keyboard walkthrough: tab to the trigger, open, tab through controls, activate, close with Escape, confirm focus returns to the trigger.
- A focus trap test must assert that tabbing past the last control stays inside and that Shift+Tab from the first stays inside.
- `color-contrast` is not reliable under jsdom. Verify contrast in a real browser or with a design-token check.
- Automated rules cover only a subset of WCAG issues. Record the manual checks and the assistive technology/browser used.

## 9. SSR and hydration smoke

- Render the route or component with the framework's server API (`renderToString`, `renderToReadableStream` or the framework's route renderer).
- Hydrate the produced markup with the same providers and data.
- Fail on hydration mismatch console errors and on missing interactive behavior after hydration.
- Assert the initial HTML contains the critical content and a sensible fallback, not a blank shell.
- Use a real browser for streaming, Server Components, view transitions and anything that depends on layout.

## 10. Snapshots and flake control

- Snapshot only small, stable output whose diff a reviewer will read. Name the snapshot and keep it scoped.
- Do not snapshot a whole page or a large component tree; it hides intent and invites blind acceptance.
- Review every change. If a snapshot diff is too large to review, replace it with explicit assertions.
- Control time, timezone, locale, randomness and network. Seed random generators and freeze the clock at a named instant.
- Reset module-level state; do not rely on test order. Run the file with a randomized order if the runner supports it.
- Repeat a suspicious async test several times in isolation and in the full file before calling it stable.

## 11. Test report template

```markdown
# React test review — <component or flow> — <YYYY-MM-DD>

- Runner / DOM / React / RTL / user-event / MSW / axe: <versions>
- Command: <focused command>; full command: <command>
- Providers: <router, theme, i18n, query, store>
- Network boundary: <MSW or alternative>; handlers: <paths>
- Browser-only checks: <command and scenario, or "not run">

| Scenario | Level | Evidence | Status |
|---|---|---|---|
| Happy path | component | <test name> | passed |
| Loading | integration | <test name> | passed |
| Empty | component | <test name> | passed |
| Error + retry | integration | <test name> | passed |
| Keyboard/focus | browser | <manual or test> | passed / not run |
| axe | component | <result> | passed / incomplete |

## Mutation check

- Broke: <behavior>; observed failure: <test name>; restored: yes

## Gaps

- <behavior not covered and why>
- <environment not exercised>
```

## 12. Completion checklist

- Every test name describes a user scenario.
- Every assertion checks a visible or accessible outcome.
- Queries use role, label or visible text; test IDs have a stated reason.
- All interactions are awaited; no sleeps; timers are restored.
- Providers match production; network is mocked at the boundary; state is reset.
- Loading, empty, error, unauthorized and retry paths are covered where applicable.
- Keyboard and focus behavior is asserted for interactive components; axe is run on meaningful states.
- No secret, token or real customer data is present.
- Focused and full commands were run, and unverified areas are reported.
