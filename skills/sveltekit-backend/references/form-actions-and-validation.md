# Form actions and validation

Load when building or reviewing an `actions` export, choosing between `fail`, `error` and `redirect`, or wiring `use:enhance`.

## Action shape

Actions live in `+page.server.js` and are invoked by `POST` from a `<form>`.

```js
/** @type {import('./$types').Actions} */
export const actions = {
  default: async ({ request, cookies, locals }) => { /* ... */ }
  // or named actions:
  // login: async (event) => { ... }
};
```

- Default and named actions cannot coexist on one page. A named action keeps `?/name` in the URL, so a later default POST would hit the wrong action.
- Invoke a named action with `action="?/login"` or `formaction="?/login"`.
- The action receives the full `RequestEvent`, including `cookies`, `locals`, `platform`, `request`, `url` and `params`.
- After the action, the page re-renders and its `load` functions run. `handle` does **not** rerun first.

## Reading input

```js
const data = await request.formData();
const email = data.get('email');          // string | File | null
const avatar = data.get('avatar');        // may be a File
```

- Treat every value as untrusted and possibly `null`.
- Bound file size and count; an unbounded upload is a denial-of-service vector.
- Read the body once. Do not mix `formData()` with `json()`.
- Coerce deliberately: `Number(...)` then check `Number.isFinite`, trim strings, reject arrays where a scalar is expected.

## Returning results

```js
import { fail, redirect } from '@sveltejs/kit';

export const actions = {
  login: async ({ request, cookies, locals, url }) => {
    const data = await request.formData();
    const email = String(data.get('email') ?? '').trim();
    const password = String(data.get('password') ?? '');

    if (!email || !email.includes('@')) {
      return fail(400, { email, missing: true });      // never echo the password
    }

    const user = await authenticate(email, password);
    if (!user) {
      return fail(400, { email, incorrect: true });
    }

    const session = await createSession(user.id);
    cookies.set('session', session.id, {
      path: '/',
      httpOnly: true,
      secure: true,
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7
    });
    locals.user = user;                                  // handle will not rerun

    const target = safeRedirect(url.searchParams.get('redirectTo'));
    redirect(303, target ?? '/account');
  }
};
```

- `fail(status, data)` returns an `ActionFailure`. Data is available as `form` on the page and `page.form` app-wide until the next update.
- `error(status, message)` is for HTTP errors, not field validation.
- `redirect(303, ...)` after a successful POST turns it into a GET. Other `3xx` codes are possible but `303` is the usual post-form choice.
- Returning plain data gives status `200`; returning nothing gives `204`; `fail` carries its status.
- The returned data must be JSON-serializable. Keep it small and safe.

## Open redirects

A `redirectTo` query parameter is attacker-controlled. Accept only a same-origin relative path:

```js
function safeRedirect(value) {
  if (!value || !value.startsWith('/') || value.startsWith('//')) return null;
  return value;
}
```

Prefer deriving the destination from server state over a client-supplied URL.

## Progressive enhancement

```svelte
<script>
  import { enhance } from '$app/forms';
  let { form } = $props();
</script>

<form method="POST" action="?/login" use:enhance>
  {#if form?.incorrect}<p>Invalid credentials</p>{/if}
  <input name="email" value={form?.email ?? ''} />
  <input name="password" type="password" />
  <button>Log in</button>
</form>
```

- `use:enhance` only works on `method="POST"` forms that target a `+page.server.js` action.
- The default behavior updates `form`, `page.form` and `page.status`, resets the form, refreshes data after success, follows redirects and renders the nearest error boundary.
- A custom `SubmitFunction` can show pending UI; call `update(...)` or `applyAction(result)` to keep the default behavior. `update({ reset: false })` preserves fields, `update({ navigate: false })` stays on the current page for cross-page actions.
- If a `+server.js` shares the route, fetch posts there by default; send `x-sveltekit-action: true` to hit the action instead.
- SvelteKit 3 documents experimental remote functions as a possible future replacement for some action use cases. The API may change; prefer stable form actions unless the project already opted in.

## Validation checklist

- Presence, type, range, length and format checked server-side.
- Authorization checked before the write.
- Only allowlisted fields mass-assigned; never spread `Object.fromEntries(formData)` into a model.
- Password and tokens never returned to the page or logged.
- Uniqueness and race conditions enforced by the database, not a prior `SELECT`.
- One transaction for multi-step writes; a retry or idempotency key for double submits.
- Errors mapped to fields, with a page-level message for unknown failures.
- CSRF origin check left enabled.

## Verification

- Submit with JavaScript off, then on; compare status, redirect and rendered errors.
- Assert the `Set-Cookie` attributes and that the session survives a reload.
- Submit invalid input and confirm only safe values are echoed.
- Submit twice quickly and confirm no duplicate side effect.
- Post from a different origin against a production-like build and confirm rejection.
