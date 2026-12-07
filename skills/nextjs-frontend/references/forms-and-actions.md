# Forms and actions

## When to load this reference

Load when implementing or reviewing a Next.js form that calls a Server Function: choosing `useActionState`, `useFormStatus` or `useOptimistic`, designing returned validation errors, preserving submitted values, supporting progressive enhancement, or preventing duplicate mutations.

## 1. Start from the form, not the button

A Server Function is an async function marked with `"use server"`. In a mutation context it is called a Server Action. When passed to `<form action={...}>`, React submits it with the form's `FormData`; Next.js can return updated UI and data in one roundtrip.

```tsx
// app/invoices/actions.ts
'use server'
import { auth } from '@/lib/auth'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

export async function createInvoice(_prev: State, formData: FormData): Promise<State> {
  const session = await auth()
  if (!session) return { ok: false, formError: 'Your session expired. Sign in again.' }

  const title = String(formData.get('title') ?? '').trim()
  if (title.length < 3) {
    return { ok: false, fieldErrors: { title: 'Use at least 3 characters.' }, values: { title } }
  }

  await db.invoices.create({ title, ownerId: session.user.id })
  revalidatePath('/invoices')
  redirect('/invoices') // throws; place after revalidation
}
```

Every control needs a `name`; disabled controls and unchecked boxes are absent from `FormData`. The action is a POST endpoint reachable without the UI: validate and authorize inside it, and treat it like a public API route.

## 2. The form state machine

| State | Trigger | UI requirement |
|---|---|---|
| Idle | Initial render | Submit enabled; no stale errors. |
| Pending | Action in flight | Submit control shows progress and is non-interactive; keep the form values visible. |
| Success | Action resolves | Navigate, close the dialog, or show confirmation; reset fields only when appropriate. |
| Validation error | Action returns field errors | Associate each message with its input; focus the first invalid field or an error summary. |
| Server error | Action returns a form-level error | Keep the form usable; offer retry and preserve values. |
| Unexpected error | Action throws | Reach `error.tsx` or the nearest error boundary with a recovery action. |

A form that only handles pending and success is incomplete.

## 3. `useActionState`

`useActionState` returns `[state, dispatchAction, isPending]`. The reducer action receives the previous state first and the payload second; when used as a form action, the payload is `FormData`.

```tsx
'use client'
import { useActionState } from 'react'
import { createInvoice, type State } from './actions'

export function InvoiceForm() {
  const [state, action, pending] = useActionState<State, FormData>(createInvoice, { ok: false })
  const error = state.fieldErrors?.title

  return (
    <form action={action}>
      <label htmlFor="title">Title</label>
      <input id="title" name="title" defaultValue={state.values?.title ?? ''}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? 'title-error' : undefined} />
      {error && <p id="title-error">{error}</p>}
      {state.formError && <p role="alert">{state.formError}</p>}
      <button type="submit" disabled={pending}>
        {pending ? 'Creating…' : 'Create invoice'}
      </button>
    </form>
  )
}
```

- The state returned by a Server Function must be serializable: plain objects, arrays, strings, numbers and booleans. Do not return `Error`, `Map`, class instances or functions.
- Dispatches are queued and executed sequentially, each receiving the previous result. Do not use `useActionState` for parallel independent mutations.
- If you call `dispatchAction` yourself, wrap it in `startTransition` or pass it to an action prop. Otherwise `isPending` does not update and development warns.
- Throw unexpected errors; return expected validation and business errors as state. A thrown error cancels queued actions and shows the nearest error boundary.
- `useActionState` has no reset function. Return an explicit reset state, or remount with a `key`.

## 4. `useFormStatus` for nested controls

`useFormStatus` reads the submission state of the nearest parent `<form>` and must be rendered in a child Client Component. It is the right tool when the submit button is deep in a design-system component and threading `pending` through props would be noise.

```tsx
'use client'
import { useFormStatus } from 'react-dom'

export function SubmitButton({ children }: { children: React.ReactNode }) {
  const { pending } = useFormStatus()
  return (
    <button type="submit" disabled={pending} aria-disabled={pending}>
      {pending ? 'Saving…' : children}
    </button>
  )
}
```

Use one pending mechanism per form; mixing `useActionState`'s `pending` with a second `useTransition` produces contradictory indicators. Disabling the button is feedback, not protection from retries.

## 5. Optimistic UI with `useOptimistic`

`useOptimistic` shows a temporary value while an action runs and reconciles it with server state when the action settles. Use it for reversible, low-risk updates such as adding a row, toggling a favourite or reordering a list.

```tsx
'use client'
import { useOptimistic } from 'react'
import { addItem } from './actions'

export function ItemList({ items }: { items: Item[] }) {
  const [optimistic, addOptimistic] = useOptimistic(items, (current, label: string) => [
    ...current,
    { id: `pending-${label}`, label },
  ])

  async function action(formData: FormData) {
    addOptimistic(String(formData.get('label') ?? ''))
    await addItem(formData)
  }

  return (
    <>
      <ul>{optimistic.map((item) => <li key={item.id}>{item.label}</li>)}</ul>
      <form action={action}>
        <input name="label" aria-label="New item" />
        <button type="submit">Add</button>
      </form>
    </>
  )
}
```

- The optimistic value exists only while the action is pending; the server result then wins. If the action returns an error, make that error visible after rollback.
- Do not use optimism for payments, irreversible sends or permission changes.
- Keep the temporary item's identity distinct from a server id; do not link to a record that may not exist.
- Optimism is UI state, not cache invalidation. Revalidation belongs to `nextjs-caching` and the action owner.

## 6. Progressive enhancement and its limits

Forms whose action is a Server Function work before hydration and with JavaScript disabled when rendered from a Server Component. Client Component forms queue submissions until hydration and are prioritized for hydration; after hydration the browser does not reload.

What still needs JavaScript: `useActionState` error rendering (the action can still run, but its returned state may not display before hydration), `useOptimistic` and pending indicators, client-only validation and file previews, and closing a dialog or resetting client state after success.

Test the promise you make. If the product claims a form works without JavaScript, submit it with JavaScript disabled and confirm the server response is usable. Do not claim progressive enhancement for a form that is a `div` with an `onClick`.

## 7. Validation, errors and duplicate submission

| Layer | Responsibility |
|---|---|
| HTML attributes (`required`, `type`, `maxLength`) | Fast feedback and mobile keyboards; not authoritative. |
| Client validation | Immediate UX; never the only validation. |
| Server Action | Authoritative schema validation, authorization, business rules and conflict handling. |
| Database | Uniqueness, foreign keys and transactions as the final invariant. |

For duplicate-sensitive mutations, a disabled button is not protection: retries, double taps, network replays and direct POSTs bypass it. Use an idempotency key generated for the submission, a unique constraint, or a conditional update. Scope the key to the user and operation.

Error display:

- Put the message next to the field and reference it with `aria-describedby`; set `aria-invalid` on the input. Use a summary with links to fields on a long form and move focus there after submission.
- Use `role="alert"` for a form-level failure that appears after an action; avoid announcing every keystroke.

## 8. Checklist

- [ ] The control is a real `<form>` with a submit button and named fields.
- [ ] The action validates, authorizes and scopes the mutation on the server.
- [ ] State is serializable, dispatches run in a transition or action prop, and pending is exposed once.
- [ ] Duplicate-sensitive operations are idempotent, and errors are associated and focused.

## Sources

- Next.js, "Mutating Data", last updated 2026-10-14, accessed 2026-12-07: https://nextjs.org/docs/app/getting-started/mutating-data
- React, "`useActionState`", accessed 2026-12-07: https://react.dev/reference/react/useActionState
- React, "`useFormStatus`", accessed 2026-12-07: https://react.dev/reference/react-dom/hooks/useFormStatus
- React, "`useOptimistic`", accessed 2026-12-07: https://react.dev/reference/react/useOptimistic
- MDN, "`FormData`", accessed 2026-12-07: https://developer.mozilla.org/en-US/docs/Web/API/FormData
