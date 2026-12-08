# Auth gating

## When to load this reference

Load when routes depend on session, role or onboarding state, or when a deep link arrives while the user is logged out.

## Two patterns

### Conditional navigator tree (preferred)

Render different navigators depending on state:

```tsx
if (!session) return <AuthStack />;
if (!profileComplete) return <OnboardingStack />;
return <AppStack />;
```

Advantages:

- No history pollution: protected screens are never mounted.
- No redirect loop: the tree is a function of state.
- Logout unmounts the protected tree automatically.

Costs:

- The navigator remounts on state change; persist only what should survive.
- Deep links must be buffered until the tree can accept them.

### Imperative redirect

```tsx
useEffect(() => {
  if (!session) navigation.replace('Login', { returnTo: safePath });
}, [session]);
```

Use only when the tree must stay mounted (for example a shared shell). Always `replace`, never `push`, and preserve a validated return path - not an arbitrary URL.

## Handling a protected cold link

1. Receive the URL.
2. Parse and validate the path and params.
3. If authenticated and authorized, navigate.
4. If not authenticated, store the validated path, show login, and after success navigate there.
5. If unauthorized for the role, show a safe denial screen - do not silently redirect home.

Never execute a sensitive action (refund, delete, payment) directly from a link. Navigate to the screen and require an explicit, authenticated confirmation.

## Logout and role change

- Clear session, cached user data and persisted navigation state.
- Reset the stack; do not leave the previous user's screens in history.
- On role change, re-evaluate the tree and drop unauthorized routes.

## Restoration safety

Persisted navigation state can outlive the entity it pointed at. On restore:

- check the session is still valid,
- revalidate the entity (it may be deleted or now forbidden),
- fall back to a safe route on failure,
- never restore into a screen that requires a fresh confirmation.

## Testing

| Case | Expected |
|---|---|
| Cold link while logged out | Login, then the intended screen |
| Cold link to a forbidden role | Safe denial, no data leak |
| Logout from a deep screen | Login, history cleared |
| Restore after entity deletion | Safe fallback |
| Link with `action=refund` | Screen only; confirmation required |
| Session expiry mid-flow | Re-auth, then resume or restart safely |

Record the tested devices and which link types were verified (scheme versus universal).
