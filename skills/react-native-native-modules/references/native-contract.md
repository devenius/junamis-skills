# Native module contract

## When to load this reference

Load when designing or reviewing the JavaScript/native interface: the spec, method signatures, error semantics, events, cancellation, threading expectations and cleanup.

## Principles

- Keep the native surface as small as the capability allows. Every exported method is an API you must maintain across React Native and OS upgrades.
- Model the domain, not the platform. Expose `startScan(options): Promise<ScanHandle>`, not raw SDK objects.
- Make failure explicit: typed error codes, not free-text messages.
- Prefer promise-based one-shot operations and an event stream for continuous data.
- Never pass non-serializable objects across the boundary; pass IDs and primitives.

## Spec shape

A TurboModule spec is a TypeScript (or Flow) file that extends `TurboModule`:

```ts
import type {TurboModule} from 'react-native';
import {TurboModuleRegistry} from 'react-native';

export interface Spec extends TurboModule {
  readValue(key: string): Promise<string | null>;
  writeValue(key: string, value: string): Promise<void>;
}

export default TurboModuleRegistry.getEnforcing<Spec>('NativeKeyValue');
```

Rules:

- Module names use a `Native` prefix in the spec file and a stable runtime name.
- `getEnforcing` throws when the module is missing; `get` returns `null`. Prefer `get` plus a deliberate fallback when the module is optional, and `getEnforcing` only when absence is a programming error.
- Keep nullable results explicit (`string | null`) instead of sentinel strings.
- Codegen-supported types only; check the official appendix for the current list.

## Error semantics

Define a small, stable set of codes, for example:

| Code | Meaning | Recoverable |
|---|---|---|
| `E_UNAVAILABLE` | Module or hardware absent | Yes, degrade |
| `E_PERMISSION_DENIED` | User denied | Yes, explain and offer settings |
| `E_PERMISSION_PERMANENT` | Denied permanently | Yes, settings path |
| `E_CANCELLED` | Operation cancelled | Yes, no error UI |
| `E_INVALID_ARGUMENT` | Bad input | No, programming error |
| `E_IO` | Native operation failed | Maybe, retry with backoff |

Reject promises with an error carrying `code` and a non-sensitive `message`. Never include file paths, tokens or user data in a message that reaches logs.

## Events

- Define events in the spec with the platform's typed event shape.
- Document payload schema, frequency and whether events can arrive after unmount.
- Batch high-frequency data (for example, throttle sensor samples) instead of emitting per frame.
- Always return an unsubscribe function and remove the listener on unmount and on module reload.
- Test Fast Refresh and a full reload for leaked listeners.

## Threading

Document per method:

- which thread it runs on,
- whether it blocks,
- whether the result callback is on the same thread.

Keep UI-affecting calls on the main thread and move I/O, crypto and sensor processing to a background queue/executor.

## Cancellation and lifecycle

- Long-running work needs a cancel path and a handle.
- Handle app background/foreground transitions explicitly.
- Release native resources on invalidation and on host destroy.
- Guard against calls after the React context is torn down.

## Testing the contract

- Unit-test the JS wrapper with a mocked module, covering success, each error code and cancellation.
- Add a native unit test for parsing/validation where practical.
- Verify the real module on a device for hardware and permission paths.
