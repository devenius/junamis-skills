# Link matrix

## When to load this reference

Load when configuring deep links, universal links or app links, or when a link opens the app but lands on the wrong screen.

## Build the matrix first

For every route, record:

| Field | Example |
|---|---|
| URL pattern | `https://app.example.com/product/:id` |
| Scheme form | `myapp://product/42` |
| Route | `ProductDetail` in `HomeStack` |
| Params | `id: string` (required), `ref?: string` |
| Auth | Required / optional |
| Entry points | Link, push, tab, QR, OAuth callback |
| Cold start | Must resolve from a killed app |
| Warm start | Must update an already-running app |
| Fallback | `NotFound` with a safe home action |

## React Navigation configuration

```ts
const linking = {
  prefixes: ['myapp://', 'https://app.example.com'],
  config: {
    screens: {
      Home: {
        screens: {
          Product: 'product/:id',
        },
      },
      NotFound: '*',
    },
  },
};
```

`NavigationContainer linking={linking}` (dynamic) or the equivalent static configuration handles both cold and warm starts. Mirror the navigator tree exactly; a missing nesting level is a common cause of "opens but goes home".

## Cold versus warm start

- **Cold start**: the OS launches the app with the URL. `getInitialURL` returns it. The navigator must be able to resolve it before the first meaningful render, or it will show home.
- **Warm start**: the app is running. `subscribe` receives the event. Update state without duplicating screens.

Custom `getInitialURL`/`subscribe` are the integration point for push notifications; make sure a notification URL and a link event do not both navigate.

## Deduplication

A single tap can produce several events (link plus notification, or a replay after restore). Derive a route identity from the path plus relevant params, keep the last handled identity, and ignore repeats within a short window.

## Param validation

```ts
function parseProductId(raw: unknown): string {
  if (typeof raw !== 'string' || !/^[0-9a-f-]{36}$/.test(raw)) {
    throw new LinkError('E_INVALID_PARAM');
  }
  return raw;
}
```

Validate at the boundary. Never pass a raw URL param into a query, a payment, or a file path.

## Expo Router

Expo Router derives links from the `app/` tree. File conventions, route groups and typed routes belong to `expo-architecture`; this reference owns:

- the URL each file produces,
- dynamic segment validation,
- `+not-found` handling,
- cold/warm behavior and notification integration.

## Universal/app links

- iOS: associated domains plus `apple-app-site-association` served with the correct content type.
- Android: `autoVerify` intent filters plus `assetlinks.json`.
- Test both verified and unverified states; verification failure changes which app handles the link.

## Test commands

```bash
npx uri-scheme open "myapp://product/42" --ios
npx uri-scheme open "myapp://product/42" --android
xcrun simctl openurl booted "https://app.example.com/product/42"
adb shell am start -W -a android.intent.action.VIEW -d "https://app.example.com/product/42" com.example.app
```

Record which links were tested as scheme links versus verified universal links; a simulator scheme test is not proof that a store-installed universal link works.
