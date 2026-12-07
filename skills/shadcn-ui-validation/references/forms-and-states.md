# Forms and states

## When to load this reference

Load when validating a shadcn/ui form built with `Field` and a form library, when errors or pending states are hard to observe, or when a component's empty, loading, disabled, invalid, success or failure state needs a test. Use `frontend-forms` for validation policy and submission design; this reference checks the shadcn/ui wiring.

## Field anatomy

The current shadcn/ui form guidance composes a form library with `Field` parts:

| Part | Responsibility |
|---|---|
| `Field` | Layout and invalid styling context; `data-invalid` when invalid |
| `FieldLabel` | Visible label connected to the control by `htmlFor`/`id` |
| `FieldDescription` | Persistent hint or format guidance |
| `FieldError` | Error message next to the control |
| `FieldGroup` | Spacing and grouping of related fields |
| `FieldSet` / `FieldLegend` | Grouped choices such as checkbox or radio sets |
| `Controller` | Connects a controlled component to the form library |

A typical field:

```tsx
<Controller
  name="title"
  control={form.control}
  render={({ field, fieldState }) => (
    <Field data-invalid={fieldState.invalid}>
      <FieldLabel htmlFor="bug-title">Bug title</FieldLabel>
      <Input
        {...field}
        id="bug-title"
        aria-invalid={fieldState.invalid}
        aria-describedby={
          fieldState.invalid ? "bug-title-help bug-title-error" : "bug-title-help"
        }
      />
      <FieldDescription id="bug-title-help">
        A short summary of the problem.
      </FieldDescription>
      {fieldState.invalid && (
        <div id="bug-title-error">
          <FieldError errors={[fieldState.error]} />
        </div>
      )}
    </Field>
  )}
/>
```

Adapt IDs and imports to the installed project. The exact `Field` exports and props are version-dependent.

## Validation checks

1. **Timing.** Validate on blur after the first interaction and on submit; revalidate on change once a field is invalid. The form library's mode (`onBlur`, `onChange`, `onSubmit`, `onTouched`, `all`) must match the intended policy.
2. **Message association.** The control has `aria-invalid="true"` and references the visible message. `data-invalid` alone is not announced.
3. **Message quality.** The error identifies the field, the problem and a correction. It is not only a color or an icon.
4. **Server authority.** Client validation is convenience. Submit a value that bypasses the client rules and confirm the server rejects it.
5. **Server field errors.** Map each returned field error to the exact control and show a form-level fallback for unmapped errors.
6. **Preservation.** A failed request, timeout or validation error must not clear the draft.
7. **Reset semantics.** Reset clears to documented defaults only after confirmation; it does not silently discard a dirty form.

## Submission states

| State | What to verify |
|---|---|
| Idle | Submit is enabled according to current validity; no stale error |
| Pending | Single-flight guard, visible/announced progress, values remain visible |
| Success | Confirmation is announced; destructive reset happens only after confirmed success |
| Client invalid | Focus moves to the first invalid field or error summary; field errors are associated |
| Server invalid | Returned errors map to fields; unmapped errors get a form-level message |
| Network failure | Draft preserved; retry is safe and explained |
| Timeout | No double submit; a retry does not duplicate a create |
| `401` | Re-authenticate and return to the same draft where the product supports it |
| `429` | Explain when to retry; do not loop automatically |
| `500` | Preserve input and offer a safe retry; do not claim success |
| Offline | Disable or queue intentionally; do not lose data silently |

A disabled submit button is not a single-flight guard. Keyboard submit, double click, retry and programmatic submission must all be guarded, with server idempotency for creates.

## Component state matrix

Apply the relevant rows per component:

| State | Evidence |
|---|---|
| Default | Renders with expected semantics and tokens |
| Hover / focus-visible / active | Visual change plus visible focus |
| Selected / checked / expanded | Programmatic state matches visual state |
| Disabled | Not operable, clearly conveyed; native vs `aria-disabled` decision documented |
| Read-only | Focusable where appropriate, not editable, value submitted correctly |
| Loading | Stable layout, announced status, no duplicate action |
| Invalid | Error associated, message visible, focus path sensible |
| Empty | Explains the state and offers a next action |
| Error | Distinguishes retryable from terminal failure |
| Success | Announced once; does not steal focus unnecessarily |
| Dark / RTL / zoom | No clipping, invisible text or lost focus |

## Destructive actions

- Use an alert dialog or an explicit confirmation step for irreversible actions.
- Name the object and the consequence, not just "Are you sure?".
- Focus the least destructive action by default where the pattern allows.
- Do not close on backdrop click if the decision cannot be recovered.
- Verify the server enforces the same authorization; a hidden button is not a control.

## Announcements

- Use a live region that exists before the update; `role="status"` is polite, `role="alert"` is assertive and can interrupt.
- Announce submission progress, success and failure once, not on every keystroke.
- Toasts may be visual only if the same information is available to assistive technology. Do not let a toast be the only error path.
- Loading spinners need text or a status; animation alone conveys nothing.

## Test strategy

| Layer | What to prove |
|---|---|
| Schema/unit | Rules accept and reject the intended values, including edge cases |
| Component | Labels, descriptions, errors, disabled/pending states and keyboard submission |
| Integration | Client and server agree; field errors map; draft survives failure |
| End-to-end | A real user completes the flow, including one failure and retry |
| Accessibility | Names, error association, announcement and focus path |
| Visual | Each state in light/dark and at narrow width |

Force failures rather than hoping for them: return a field error, a form-level error, `401`, `429`, `500` and a timeout. Use test accounts and non-production data.

## Failure patterns

| Symptom | Cause | Fix |
|---|---|---|
| Error visible but not announced | No `aria-describedby` or error not in the DOM | Connect the message and keep it mounted during the update |
| Error announced twice | Duplicate live region or repeated render | Announce once; avoid nesting alert regions |
| Form clears on server error | Reset on any response | Preserve values; reset only after confirmed success |
| Two submissions | Handler not guarded | Add a pending guard and server idempotency |
| Focus lost after submit | No focus target for the result | Move focus to the summary or success heading deliberately |
| Select value not submitted | Controlled wrapper not wired to the form | Use the component's value/change props with the form field |
| Checkbox group unreadable | No fieldset/legend association | Use `FieldSet`/`FieldLegend` and group the controls |
| Required field not conveyed | Only an asterisk or color | Use native `required` or `aria-required` plus visible text |

## Sources

- shadcn/ui, *React Hook Form*, accessed 2026-12-07. <https://ui.shadcn.com/docs/forms/react-hook-form>
- shadcn/ui, *Button*, accessed 2026-12-07. <https://ui.shadcn.com/docs/components/radix/button>
- W3C, *WCAG 2.2*, Recommendation 12 December 2024: SC 3.3.1, 3.3.2, 3.3.3, 3.3.7, 3.3.8, 4.1.3; accessed 2026-12-07. <https://www.w3.org/TR/WCAG22/>
- W3C WAI, *ARIA Authoring Practices Guide (APG)*, accessed 2026-12-07. <https://www.w3.org/WAI/ARIA/apg/>
