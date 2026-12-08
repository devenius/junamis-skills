# Testing failure modes

## When to load this reference

Load when a spec is flaky, passes for the wrong reason, or fails only in CI. For setup recipes see [test levels](test-levels.md) and [HTTP, router and harnesses](http-router-harness.md).

## Symptom → cause → recovery

### Intermittent failures

- **Cause:** real timers, animation, unresolved promises, unflushed HTTP, navigation still in progress.
- **Evidence:** passes locally, fails in CI or in random order; log the pending tasks.
- **Recovery:** `fakeAsync` + `tick`/`flush`, or await a specific `whenStable`; flush every HTTP request; disable animation; end with `http.verify()`.

### `detectChanges` everywhere and still stale DOM

- **Cause:** asserting before the actual trigger (event, signal, navigation) or before async completion.
- **Recovery:** identify the trigger, await it, then detect once and assert. Remove speculative calls.

### Null injector / provider not found

- **Cause:** missing standalone import, wrong token, or a provider only in the app config.
- **Recovery:** add the real dependency to `imports`/`providers`; read the error's token name; do not add a fake to silence it.

### Test passes with a broken app (over-mocking)

- **Cause:** the service under test or its internals were mocked.
- **Recovery:** import the real unit; fake only HTTP, time or an external system.

### CSS-selector brittleness

- **Cause:** asserting DOM structure or class names.
- **Recovery:** query by role, label or text; use a CDK harness for library components.

### Order-dependent failures

- **Cause:** root singleton state or shared fixture retained between specs.
- **Recovery:** fresh provider per spec, reset in `beforeEach`, or randomize order to expose it.

### Outstanding HTTP request error at teardown

- **Cause:** a request was issued but never flushed, often from a resolver or effect.
- **Recovery:** `expectOne`/`match` and flush each request, including error paths; check effects that fire requests.

### Signal or effect assertion races

- **Cause:** reading an effect's result before it flushes.
- **Recovery:** flush effects with the version's helper (`TestBed.tick()`; `flushEffects` is deprecated), then assert.

### Harness not found / harness misuse

- **Cause:** wrong loader (overlay versus fixture), missing test harness environment, or a component not instrumented.
- **Recovery:** use `documentRootLoader` for overlays, ensure the harness environment, and assert behavior rather than internals.

### Accessibility "test" that proves nothing

- **Cause:** axe-only or snapshot-only assertions.
- **Recovery:** add role/name/focus/keyboard/live-region assertions; document what needs manual review.

### SSR-only crash untested

- **Cause:** specs run only in the browser environment.
- **Recovery:** add a server-render smoke test for routes that SSR; guard browser APIs.

### Secret or production endpoint in a spec

- **Cause:** copied config or a real token.
- **Recovery:** refuse, replace with a stub boundary or ephemeral identity, and report the leak risk.

### Runner migration breakage

- **Cause:** mixing Jasmine, Jest and Vitest globals or fake timers.
- **Recovery:** pick the project's runner, use its spy and timer APIs, and migrate in slices with the suite green.

## Stop conditions

- No runnable test environment.
- Non-deterministic time or network that cannot be controlled.
- Behavior observable only in a real browser or device.
- A fix that requires changing another owner's source or shared configuration.

Report `blocked` with the missing evidence and the smallest next step. Never claim a spec passed unless it ran.
