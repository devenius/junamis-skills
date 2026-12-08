# Forms and enhancement

## When to load this reference

Load when building, reviewing or debugging a SvelteKit form: default or named actions, `use:enhance`, pending and optimistic UI, validation error display, or file uploads.

## Baseline: no JavaScript

```svelte
<form method="POST">
  <label>Email <input name="email" type="email" /></label>
  <label>Password <input name="password" type="password" /></label>
  <button>Log in</button>
</form>
```

```js
// +page.server.js
export const actions = {
  default: async ({ request, cookies }) => {
    const data = await request.formData();
    const email = data.get('email');
    if (typeof email !== 'string' || !email.includes('@')) {
      return fail(400, { email, errors: { email: 'Enter a valid email' } });
    }
    // authenticate, then redirect('/account')
  }
};
```

This works with JavaScript disabled. Keep it working.

## Enhancement

```svelte
<script lang="ts">
  import { enhance } from '$app/forms';
  import type { PageProps } from './$types';
  let { form }: PageProps = $props();
</script>

<form method="POST" use:enhance>
  <input name="email" value={form?.email ?? ''} />
  {#if form?.errors?.email}<p role="alert">{form.errors.email}</p>{/if}
  <button>Save</button>
</form>
```

`use:enhance` intercepts submission, sends the action result back, and updates `form` and `page` without a full reload. Without arguments it behaves like the native submission, including navigation for cross-page actions.

## Custom enhancement

```svelte
<form
  method="POST"
  use:enhance={({ formData, cancel }) => {
    if (!formData.get('confirm')) { cancel(); return; }
    return async ({ result, update }) => {
      if (result.type === 'failure') { /* show field errors */ }
      await update(); // apply the default result handling
    };
  }}
>
```

- Return `update()` to get default behavior, or `update({ reset: false })` to keep inputs.
- `applyAction(result)` applies a result manually; `deserialize` parses serialized data.
- Optimistic UI: mutate local state before the response, then reconcile with `result.data` or roll back on failure.

## Result types

| `result.type` | Meaning | Typical UI |
|---|---|---|
| `success` | Action returned data (HTTP 200) | Show success, maybe reset form |
| `failure` | Action called `fail(status, data)` (400–599) | Render field errors, keep values |
| `redirect` | Action threw `redirect(...)` | Kit follows it |
| `error` | Unexpected error | Generic message, log server-side |

When the action returns nothing, the response is 204. When it returns data, 200. `fail` status is surfaced to `page.status` and to enhanced responses.

## Validation

- Validate on the server, always. Client validation is a UX nicety.
- Return `fail(422, { values, errors })` rather than throwing for expected invalid input.
- Re-render submitted values so the user does not retype them.
- For nested or repeated fields, use `formData.getAll(name)` or a schema parser.
- File uploads require `enctype="multipart/form-data"`; read `request.formData()` on the server.

## Security

- Authorize inside the action; a hidden field or disabled button is not a control.
- Use Kit's CSRF protection; in Kit 3 origin checking is configured through `csrf.trustedOrigins`.
- Validate content type and size before parsing large bodies.
- Do not reflect unsanitized input into HTML; Svelte escapes by default, `{@html}` does not.
- Redirect after successful mutation to avoid double submit (POST/redirect/GET).

## Review checklist

- [ ] Form works without JavaScript.
- [ ] Action validates and authorizes on the server.
- [ ] `fail` is used for field errors; `form` is rendered next to the field.
- [ ] Pending state disables double submission or is idempotent.
- [ ] Enhanced and native behavior match (especially cross-page `action`).
- [ ] No secret or internal object is returned to the client.
