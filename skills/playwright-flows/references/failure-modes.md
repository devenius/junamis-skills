# Flow failure modes and diagnostics

## Locator problems

| Symptom | Cause | Fix |
|---|---|---|
| Strict-mode violation | Several elements match | Scope or distinct name |
| Element not found | Missing, hidden or in another frame | Inspect DOM/frames; fix semantics |
| Breaks after redesign | CSS/DOM locator | Role and accessible name |
| Duplicate labels | Repeated component | Scope to row/card |
| Works in English only | Text locator with i18n | Role or pinned locale |
| Matches a hidden duplicate | Responsive duplicate markup | Filter by visibility or scope |

## Waiting problems

| Symptom | Cause | Fix |
|---|---|---|
| Passes locally, fails on CI | Missing wait or slower environment | Web-first assertion |
| Click times out though visible | Overlay, animation, disabled, `inert` | Resolve the blocking condition |
| Assertion passes on old state | Read-once `expect` | Retrying locator assertion |
| `networkidle` never settles | Polling or WebSocket app | Assert UI outcome |
| Wait resolves on the wrong response | Ambiguous URL predicate | Method + precise URL; set up before action |
| Intermittent after navigation | Asserting before the new page renders | Assert destination URL and content |
| Timeout too short for a real operation | Genuine slow path | Measure; raise only with evidence |

## Network problems

| Symptom | Cause | Fix |
|---|---|---|
| Stub leaks into another test | Worker-scoped context | Per-test routes; cleanup |
| Test passes while API is broken | Over-stubbing | Keep the subject dependency real |
| Route never matches | Glob or method mismatch | Log URL (not headers); precise predicate |
| HAR outdated | Recorded long ago | Re-record; mark expiry |
| Setup data collides | Shared seeded rows | Unique per run; cleanup |
| Auth works via API but UI test fails | Different storage | Reconcile cookies/state |

## State and context problems

| Symptom | Cause | Fix |
|---|---|---|
| Redirect to login mid-test | Expired storage state | Refresh; see playwright-setup |
| Popup assertions fail | Waiting after the click | Set up the event promise first |
| Frame actions fail | Frame not loaded or wrong selector | `frameLocator` plus retrying assertion |
| Upload ignored | Wrong input or hidden input | `filechooser` or `setInputFiles` |
| Dialog hangs the test | No listener; auto-dismiss surprises | Explicit dialog handler |

## Assertion problems

| Symptom | Cause | Fix |
|---|---|---|
| Test passes when feature is broken | Asserting spinner or page load only | Assert business outcome |
| Failure message unhelpful | Giant test, no steps | `test.step`, focused assertions |
| Multiple failures obscured | Fail-fast | `expect.soft` for independent field checks |
| Visual diff always fails | Fonts, animation, dynamic data | Disable animations, mask, pin platform |

## Anti-patterns

- `waitForTimeout` anywhere.
- `first()` to silence strict mode.
- Stubbing the endpoint under test.
- Reading text once and asserting the value.
- Logging cookies, tokens or headers.
- Bypassing login or authorization to make a flow pass.
- One test covering five user outcomes.

## Stop conditions

Report a blocker when the flow cannot be made deterministic without an application change, when the environment is destructive or shared, or when credentials are unavailable. Propose the product fix with evidence instead of adding sleeps.
