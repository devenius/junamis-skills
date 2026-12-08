# Angular child selection

Load this when deciding which Angular and adjacent skills a request needs.

## Principle

Select by the question, not by the size of the app. A narrow bug loads one child. A family-level task loads the family, names the children it uses and names the ones it deliberately does not.

## Child matrix

| Child | Owns | Load when | Do not load when |
|---|---|---|---|
| `angular-components` | Component structure, templates, inputs/outputs, projection, queries, lifecycle, `@defer`, OnPush | The component or template contract changes | The issue is a service, stream or form model |
| `angular-reactivity` | Signals, effects, RxJS, interop, async pipe, cleanup, change detection | Update timing, loops, leaks or model choice | The issue is a form control, route config or DI scope |
| `angular-forms` | Typed forms, validators, arrays, CVA, submission, error display | The form model is the subject | Only generic form UX is the subject |
| `angular-routing` | Route config, lazy loading, guards, resolvers, navigation, route-level SSR | Route shape or navigation behavior | A component not updating after navigation (also check reactivity) |
| `angular-services` | DI scope, HTTP, interceptors, service state, guards as services | Data access or injection is the subject | Vendor store selection |
| `angular-testing` | TestBed, harnesses, HTTP/router integration, signal/effect tests | Test mechanics are the subject | Test strategy or CI |

## Cross-domain matrix

| Skill | Add when | Do not add when |
|---|---|---|
| `frontend`, `frontend-*` | Layout, navigation, form UX, feedback, accessibility, i18n method is part of the outcome | Angular adaptation alone solves it |
| `typescript` | Generics, decorators, typed forms, strict template checks, DTO mapping are non-trivial | The problem is runtime behavior |
| `state-management`, `state-management-*` | Store choice, server-state policy, comparison of NgRx/signal store/service | Angular mechanics answer it |
| `testing`, `testing-*` | Strategy, fixtures, CI, coverage policy | Only TestBed mechanics |
| `frontend-accessibility` | The accessibility standard or an audit | One label or keyboard fix |
| `performance` | A budget, measurement or profile | Reactivity correctness |
| `devops-deployment` | SSR runtime, deployment, runtime config | Application architecture |

RxJS pattern depth belongs to `angular-reactivity`. Do not invent an RxJS sibling; if a project-local RxJS skill exists, it is outside this family.

## Worked examples

### Broad: authenticated admin feature

Prompt: "Plan an authenticated Angular admin feature with standalone routes, a signal-based store service, an HTTP data source and TestBed coverage."

- Load `angular` as the entry.
- Use `angular-components` for the shell, table and form-field components.
- Use `angular-reactivity` for the signal store boundary and toSignal interop.
- Use `angular-services` for the HTTP source and the auth interceptor.
- Use `angular-routing` for lazy routes and an auth guard.
- Use `angular-testing` for TestBed and the HTTP/router integration.
- Add `frontend-accessibility` because the admin UI is user-facing, and `typescript` only if the store generics are non-trivial.
- Do not load forms unless a form is part of the slice; do not load state-management unless a store choice is being made.

### Narrow: effect loop

Prompt: "This effect syncs a signal into a service and the service writes it back, causing a loop."

- Load `angular-reactivity` only.
- Do not load the family, components, services or forms. The service is the symptom, not a DI-scope question.

### Narrow: typed form

Prompt: "Add a typed reactive form with cross-field validation."

- Load `angular-forms` and `frontend-forms` for the UX. Add `angular-components` only if the field component itself must change.

### Negative: route does not load

Prompt: "The route does not show my component."

- Load `angular-routing`. If the component renders but does not update, add `angular-reactivity`.

### Negative: duplicate HTTP request

Prompt: "The POST fires twice."

- Load `angular-services` for the HTTP/retry cause, or `angular-reactivity` if the duplicate comes from multiple subscriptions. Do not load routing or forms.

## Recording non-selection

In the response, state explicitly which adjacent skills were considered and why they were not loaded. This prevents silent over-composition and makes the choice reviewable.
