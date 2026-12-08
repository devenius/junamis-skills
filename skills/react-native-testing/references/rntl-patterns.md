# RNTL patterns

## When to load this reference

Load when writing or fixing React Native Testing Library tests: queries, user events, navigation, accessibility assertions and async handling.

## Setup

- Jest preset `react-native` (or the project's preset) plus `@testing-library/react-native` as a dev dependency.
- Recent RNTL versions ship their own Jest matchers; `@testing-library/jest-native` is legacy. Use whichever the installed version documents.
- Keep `transformIgnorePatterns` correct for RN and RN-coupled packages so ESM is transformed.
- Configure `testEnvironment` and fake timers deliberately; mixing real and fake timers causes flake.

## Query priority

Prefer what a user perceives:

1. `getByRole` with an accessible `name` (most resilient).
2. `getByLabelText` / `getByPlaceholderText` for inputs.
3. `getByText` / `getByDisplayValue` for visible content.
4. `getByTestId` last, and only for elements with no accessible identity.

Use `queryBy*` for absence assertions and `findBy*` for async appearance. `getAllBy*` when several matches are legitimate.

```tsx
const { getByRole } = render(<LoginForm onSubmit={onSubmit} />);
fireEvent.changeText(getByPlaceholderText('Email'), 'user@example.com');
fireEvent.press(getByRole('button', { name: 'Sign in' }));
```

## fireEvent versus userEvent

- `fireEvent` dispatches a single event; it is fast and fine for simple handlers.
- `userEvent` models a real interaction sequence (focus, press, type) and is closer to a user. Use `await`:

```tsx
const user = userEvent.setup();
await user.type(getByPlaceholderText('Email'), 'user@example.com');
await user.press(getByRole('button', { name: 'Sign in' }));
```

Prefer `userEvent` for interactions that depend on focus or event order.

## Accessibility assertions

Assert the semantics users with assistive technology rely on, not styling:

```tsx
expect(getByRole('button', { name: 'Save' })).toBeDisabled();
expect(getByRole('checkbox', { name: 'Subscribe' })).toBeChecked();
expect(getByRole('switch')).toHaveAccessibilityValue({ now: 1, min: 0, max: 1 });
```

Matcher names vary by RNTL version (`toBeOnTheScreen`, `toBeDisabled`, `toBeEnabled`, `toBeChecked`, `toBeExpanded`, `toBeBusy`, `toHaveTextContent`, `toHaveAccessibilityValue`, `toBeVisible`, `toBeEmptyElement`, `toHaveStyle`). Confirm against the installed version's docs.

## Navigation wrapper

Render inside a real container with a known initial route instead of mocking `useNavigation`:

```tsx
render(
  <NavigationContainer initialState={initialState}>
    <RootNavigator />
  </NavigationContainer>,
);
```

Test auth gates and parameter passing here; test link *parsing* as pure logic and link *delivery* in E2E.

## Async behavior

- Use `await screen.findByText('Loaded')` or `waitFor(() => expect(...))` for state that settles.
- Avoid arbitrary `sleep`; if you must advance time, use fake timers and `act`.
- Wrap state updates that happen outside events in `act`.
- Reset mocks and storage in `beforeEach`/`afterEach`.

## Common mocks

```ts
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
// gesture handler, reanimated, safe-area-context and image mocks:
// use each library's documented jest setup for the installed version.
```

Do not copy stale mock paths from older tutorials; read the library's current testing docs.

## Anti-patterns

- Snapshot of a whole screen as the main assertion.
- Querying by test ID when a role and name exist.
- Leaving timers or promises pending between tests.
- Mocking the hook or component you are supposedly testing.
