# Backend failure modes

Load when a SvelteKit server path misbehaves and you need a cause, a diagnostic and a recovery, not a generic checklist.

## Symptom to cause

| Symptom | Likely cause | Diagnostic | Recovery |
|---|---|---|---|
| Build fails: private module imported into client | `$app/env/private`, `$env/*/private`, `#lib/server/*` (`$lib/server` on Kit 2) or a DB driver imported from `+page.js`, `+layout.js` or a component | Read the import chain in the build error; grep the client bundle | Move the import to `+page.server.js`, `+layout.server.js`, `+server.js` or a server-only module |
| `Cross-site POST form submissions are forbidden` | Request origin differs from the trusted origin (proxy, wrong `ORIGIN`, preview domain, missing host header) | Log `request.headers.get('origin')`, `event.url.origin` and the configured origin | Set `paths.origin` or `ORIGIN`; configure trusted proxy headers; never disable the check |
| `Set-Cookie` present but session not restored | Cookie `path`, `secure`, `sameSite`, domain or expiry mismatch; browser dropped it | Inspect the cookie in devtools and the response header | Align attributes with the request URL; use `path: '/'`; use `secure` only over HTTPS |
| `locals.user` is stale after login/logout | `handle` ran before the action and did not rerun | Log `locals` in the action and the following `load` | Update `locals` in the action, or redirect so a new request runs `handle` |
| `405 Method Not Allowed` on form submit | No action with that name, or no matching method export in `+server` | List exported actions/methods; check the `?/name` in the form | Add the action/method or fix the form target |
| Action returns data but `form` is `undefined` | Form posts to another route/action; `use:enhance` on a non-POST form; wrong `PageProps` type | Compare the `action` attribute with the action that returned data | Align the action URL and the `form` prop |
| `Cannot stringify arbitrary non-POJOs` / serialization error | Returning a class instance, ORM entity or function from a server `load` or action | Inspect the returned object | Return a plain DTO or add a deliberate transport |
| Unhandled rejection warning / server crash while streaming | A streamed promise rejected before rendering started and had no `catch` | Look for the promise returned from `load` | Attach a handling `catch` to every streamed promise |
| Body already consumed | `request.json()` after `formData()` (or vice versa) | Read the handler | Parse the body once and pass the result down |
| `Cannot set headers after they are sent` | `setHeaders` or a redirect after streaming began | Check ordering in `load` | Decide headers and status before returning streamed data |
| 500 in production with a blank page | `handleError` returned an unsafe object, or an adapter/runtime limitation (no `fs`, timeout, memory) | Read server logs and the platform log; reproduce with `vite preview` | Return a safe `App.Error`; use `$app/server` `read` instead of `fs`; reduce work |
| Auth bypass despite a layout guard | Layout `load` cached across navigation or run concurrently with page load | Remove the guard temporarily and observe access | Guard in `handle` and/or each server entry point |
| Redirect swallowed | `redirect()` inside a broad `try/catch` | Inspect the catch block | Re-throw redirects and HTTP errors, or narrow the `try` |
| Session fixation | Session id not rotated on login | Compare pre/post login cookie | Regenerate the id and invalidate the old one |

## Authorization mistakes

- Trusting a client-supplied `userId`, role or `redirectTo`.
- Checking authentication in a layout but not authorization in the action that writes.
- Returning different errors for "not found" and "not yours" when that reveals existence; choose deliberately.
- Using `url`/`params` from a remote-function request as proof of the caller's identity.
- Assuming a hidden button is an access control.

## Error-shape mistakes

- Leaking `error.message` or a stack trace from an unknown error.
- Using `fail` for an authentication failure that should be `401`, or `error` for field validation.
- Returning `200` with `{ error: ... }` instead of a real status.
- Redirecting after a failed validation and losing the submitted values.
- Logging the password, token or full request body.

## Recovery sequence

1. Reproduce with the smallest request (curl, a focused test, a single route).
2. Decide which layer failed: browser bundle, `handle`, `load`, action, endpoint, adapter/runtime or data store.
3. Capture evidence - status, headers, server log with id, stack - before changing code.
4. Fix the cause, not the symptom; do not disable CSRF, loosen a cookie, or expose an error to make it pass.
5. Add a regression test at the level that failed.
6. Re-check the happy path, the unauthorized path and the invalid-input path.

## Reporting blocked work

Report `blocked` when the version, dependency, credentials, database, platform access or reproduction is missing. State what was tried, what evidence is missing, and the smallest decision or access needed to continue. Do not present a conditional guess as verified.
