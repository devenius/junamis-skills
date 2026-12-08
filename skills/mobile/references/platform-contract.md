# Platform contract

The platform differences that change an answer. Read this before advising on behavior that must work on both iOS and Android.

## Navigation and system UI

| Concern | iOS | Android |
|---|---|---|
| Back | Leading-edge interactive pop; swipe from edge; navigation bar button | System back gesture or button, hardware key on older devices; predictive back where supported |
| Modal dismissal | Page sheet with swipe-down; explicit close button | Full-screen dialog or bottom sheet; back dismisses |
| Tab reselect | Convention-dependent: scroll to top or pop to root | Same convention must be chosen and tested |
| System bars | Status bar and home indicator; safe areas at top and bottom | Status, caption and navigation bars; edge-to-edge is enforced at target SDK 35+ on Android 15+ |
| Cutout | Notch / Dynamic Island | Display cutout, varies by device |

Implications:

- Never hard-code status-bar height. Use the platform safe-area provider.
- Back behavior is a product decision, not a library default. Decide what back does on a nested screen, a modal and a form with unsaved input.
- iOS and Android differ on where the primary action lives (top trailing vs bottom/FAB). Follow the platform unless the product deliberately unifies.

## Lifecycle

- **Cold start**: process created, state empty. Deep links and notifications may deliver here before any UI exists.
- **Warm start**: process alive, backgrounded. State may be stale or the session expired.
- **Process death**: the OS may kill a backgrounded app at any time. Only persisted state survives; in-memory queues and navigation stacks do not.
- Restoration is best-effort: the OS may restore a route after the session expired, so re-authorize before rendering.

## Permissions and privacy

- Request a permission at the moment it is needed, with context, not at launch.
- Each platform requires a usage description or manifest declaration. A missing one can crash the app or block review.
- Denied is a normal path: provide a degraded experience and a route to settings.
- Declarations to the store must match what the binary actually collects and accesses.

## Storage

| Need | Prefer |
|---|---|
| Structured, queryable offline data | SQLite (native, or Expo SQLite / Flutter SQLite packages) |
| Small key-value flags | Platform preferences or a key-value store |
| Tokens, keys, small secrets | iOS Keychain / Android Keystore-backed storage |
| Sensitive database | Encrypted SQLite (e.g. SQLCipher) with a key held in secure storage |

Large JSON blobs in key-value storage grow unbounded and block startup; use a database when you query it.

## Distribution and release

- **App Store**: signing identities and provisioning, review guidelines, version/build numbers, TestFlight, phased release.
- **Google Play**: upload key and app-signing key, version codes (monotonic), tracks (internal/closed/open/production), staged rollout, target-API policy.
- A shipped binary cannot be downgraded for users. Signing keys, metadata and rollout percentages are owner-controlled.
- An over-the-air update cannot add native capability; treat the runtime version as the binary/update contract.

## Background work

Both platforms throttle background execution. Treat sync as opportunistic and reconcile on foreground. Do not promise a background task will run promptly; verify the installed OS documentation for limits.

## Accessibility

| | iOS | Android |
|---|---|---|
| Screen reader | VoiceOver | TalkBack |
| Text scaling | Dynamic Type | System font scale |
| Switch input | Switch Control | Switch Access |
| Contrast | System settings plus app tokens | System settings plus app tokens |

Test with the real screen reader on a device or with the platform's inspector; a visual pass is not evidence.

## Evidence matrix

Record for each check: device or simulator, OS version, build number, theme, font scale, keyboard state, network condition and screen reader. A screenshot from one cell proves one cell.
