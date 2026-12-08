---
name: angular-components
description: "Use when Angular component structure or its template contract is the subject: designing standalone components, choosing decorator inputs/outputs versus input()/output()/model(), fixing lifecycle or query timing, adding content projection, using @if/@for/@switch or @defer, setting host bindings, debugging OnPush change detection, or migrating an NgModule-declared component to standalone. Covers the shape of a component and its public template API, not signals in services, forms, routing or TestBed setup."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: angular
  category: web-frontend
  kind: capability
---

# Angular components

## Purpose and activation

Own the shape of an Angular component and the contract it exposes to templates and consumers: standalone or NgModule declaration, inputs and outputs, two-way models, host bindings, content projection, queries, lifecycle, change-detection strategy and component-level accessibility.

Activate when:

- a new component or a public component API is being designed;
- an existing component is being converted to standalone or its inputs/outputs are changing;
- a signal input or `ngOnChanges` does not behave as expected;
- a template needs control flow, `track`, projection slots or `@defer`;
- an OnPush component does not update, or a view query is read too early;
- the task is a component review before release.

## When not to use

- The broken link is a signal, effect or RxJS subscription outside the component contract: use `angular-reactivity`.
- The component needs an injected HTTP or state service: use `angular-services`.
- The template hosts a typed reactive form: use `angular-forms` and `frontend-forms`.
- The route does not load or resolve the component: use `angular-routing`.
- The component test setup or harness is the subject: use `angular-testing`.
- Generic design-system, layout or accessibility method belongs to `frontend-components`, `frontend-layout` and `frontend-accessibility`.
- Typed generics or decorator mechanics belong to `typescript`.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Angular major | `ng version` and the lockfile. Control flow, standalone defaults, signal inputs, `model()` and `@defer` availability all depend on it. |
| Declaration style | Standalone (`imports: [...]` in the decorator) versus `NgModule.declarations`. Check the nearest comparable component and its consumers. |
| Inputs and outputs | Decorator style, signal style, or mixed. Note required inputs, aliases, transforms and two-way bindings. |
| Reactivity | Signal usage, RxJS usage, `async` pipe, `OnPush`, and zone.js versus zoneless. |
| Template conventions | Built-in control flow or `*ngIf`/`*ngFor`; `track` usage; `ng-template`/`ng-container`; `@defer` usage. |
| Projection and queries | `ng-content` slots, `@ViewChild`/`@ContentChild`, signal queries, `ElementRef` and `read` options. |
| UI library | Angular Material/CDK or another library, design tokens and existing primitives. Do not mix libraries. |
| SSR | Whether the component renders on the server; any `window`/`document` use, random ids or client-only branches. |
| Testing | Existing component tests and harnesses, and the exact command CI runs. |
| Conventions | File naming, `:host` styling, encapsulation, folder placement and public exports. |

If the major is unknown and the answer depends on signal inputs, built-in control flow or `@defer`, stop and ask for the version rather than assuming.

## Workflow

1. **Discover.** Complete the table above and read the nearest comparable component plus its consumers.
2. **Classify.** New component, API change, standalone migration, template rendering issue or review. If the component is public, treat inputs, outputs and projection slots as a compatibility contract.
3. **Model the contract.** Define inputs (required/optional/default/transform), outputs, content slots and exposed queries before implementation. Decide whether the component owns or receives state.
4. **Choose the template model.** Use built-in control flow only if the major supports it; otherwise keep the existing directive style. Add a stable `track` to every list.
5. **Implement a vertical slice.** Include loading, empty, error and keyboard behavior, plus a representative consumer.
6. **Check change detection and SSR.** Confirm OnPush updates are observable, no browser global runs during server render, and deferred/async content has stable layout.
7. **Verify.** Strict template type check, component tests for inputs/outputs/projection, a keyboard check, a visual check at supported widths and a public-API review.
8. **Report.** State the contract, compatibility impact, evidence, unverified states and migration notes.

## Contract checklist

### Inputs and outputs

- Prefer one style per component. Do not declare the same input as both a decorator and a signal input.
- Decorator style: `@Input()`, `@Output()`, `ngOnChanges`. Valid in every supported major.
- Signal style: `input()`, `input.required()`, `output()`, `model()` only where the installed major provides them. A `model()` is a writable two-way input, not an output plus local state.
- Use transforms for coercion (for example string attribute to number) instead of mutating inside the child.
- Never mutate an input object or use an input as local state; clone or derive.
- Emit events with a typed payload; do not emit the internal mutable object.

### Templates and control flow

- Newer majors: `@if`, `@else`, `@for`, `@empty`, `@switch`, `@let`. Older majors: `*ngIf`, `*ngFor`, `*ngSwitch` from `CommonModule`.
- Every `@for` needs a stable `track` identity (an id, not the array index). Missing or unstable tracking causes DOM reuse bugs, lost focus and state attached to the wrong row.
- Prefer native elements and attributes; use `[attr.*]`, `[class.*]` and `[style.*]` deliberately.
- Keep template expressions cheap and side-effect free. Do not write signals there.

### Projection and queries

- Single or multi-slot `ng-content`; provide fallback content; use `ngProjectAs` when a wrapper changes the projected element.
- Content queries see projected content; view queries see the component's own template. They have different timing.
- View queries are available after the view initializes, not in `ngOnInit` unless marked static and truly static. Signal queries may be read in reactive contexts.
- Use `afterNextRender`/`afterRenderEffect` for DOM measurement where the major provides them.

### Lifecycle and change detection

- Constructor for DI only; `ngOnInit` for input-dependent setup; `ngOnChanges` for decorator inputs (signal inputs do not populate it the same way).
- `ngAfterViewInit` for view-child work; `ngOnDestroy`/`DestroyRef` for teardown.
- OnPush is a contract: update inputs immutably, use signals or observables that mark the view, or call `markForCheck` with a reason.
- Zone.js patches async APIs; a zoneless app relies on signals, events and explicit notifications. Do not assume zone.js behavior in a zoneless project.

### `@defer`

- Use only where the major supports it and only around genuinely optional, expensive content.
- Choose a trigger (`on idle`, `on viewport`, `on interaction`, `on timer`, `when`), set prefetch deliberately, and provide placeholder, loading and error blocks with reserved dimensions.
- Do not defer above-the-fold, critical or accessible-only-with-JS content. Ensure deferred content remains reachable and announced.

### Accessibility and styling

- Native controls first; labels, `aria-*`, focus management for overlays, keyboard interaction, live regions and reduced motion.
- `:host` for host styling; encapsulate deliberately. Design tokens travel through CSS custom properties, including into projected content only where intended.

## Version gates

| API | Newer major | Older major | Check |
|---|---|---|---|
| Built-in control flow | `@if`/`@for`/`@switch` | `*ngIf`/`*ngFor` | template imports |
| Standalone | Default in recent majors | Explicit `standalone: true` or NgModule | decorator and nearest module |
| Signal inputs/outputs/models | `input()`/`output()`/`model()` | `@Input`/`@Output` | installed major |
| `@defer` | Available in newer majors | Not available | installed major |
| Zoneless | Supported in newer majors | zone.js | polyfills and providers |

Do not present one major's API as universal. When the API is unavailable, use the decorator/directive equivalent and note the migration path.

## Correctness, security and accessibility

- Angular sanitizes interpolated and bound HTML. `[innerHTML]` is sanitized; bypassing with `DomSanitizer.bypassSecurityTrustHtml` is a deliberate trust decision that requires a trusted source and a threat review.
- Never build a template that concatenates user input into a style, URL or attribute without the appropriate sanitizer.
- Do not put secrets in templates; they ship to the client.
- Keep ids stable across server and client renders to avoid hydration mismatch.
- Icon-only buttons need accessible names; overlays need focus trapping and restoration.

## Failure modes and recovery

- **Input mutation.** The parent and child diverge and OnPush hides it. Derive instead of mutate; clone at the boundary.
- **Missing or unstable `track`.** DOM reuse bugs and lost focus. Track a stable id.
- **Signal/decorator mixing.** Declaring an input both ways, reading a signal input before it is set, or expecting `ngOnChanges` for a signal input. Pick one contract.
- **Projection surprises.** Content in the wrong slot, missing fallback, or styles that do not reach projected content. Inspect the slot selectors.
- **Query timing.** Reading a view query before the view exists. Move to `ngAfterViewInit` or a signal query.
- **OnPush mistakes.** In-place mutation, relying on zone.js in a zoneless app, or sprinkling `markForCheck`. Fix the update path.
- **Defer hazards.** Deferring critical content, missing placeholder dimensions, or hiding errors from assistive technology.
- **SSR hazards.** `window`/`document` in constructors or field initializers, random ids, or client-only branches rendered on the server.
- **Accessibility loss.** Div-based controls, missing labels, focus escaping overlays, or icon-only buttons without names.
- **Over-abstraction.** A generic component with boolean flags for every consumer, or a shared module that becomes a dumping ground.
- **Recovery.** Reproduce with the smallest consumer, inspect the actual DOM and change-detection mode, and report blocked work when the major or UI-library contract is unknown.

## Verification and completion criteria

```bash
ng version
npx tsc --noEmit            # strict template checking if enabled
npm test -- --watch=false
npm run lint
npm run build
```

Completion means: the input/output/projection contract is documented; the template API is valid for the installed major; every list has a stable `track`; OnPush updates were exercised; SSR-safe initialization was checked where the component renders on the server; keyboard and screen-reader behavior were reviewed; and the executed commands and results are reported. Do not claim an unrun check passed.

## Related first-party skills

- `angular` - parent entry point when the task spans several concerns.
- `angular-reactivity` - signals, RxJS and change-detection mechanics the component consumes.
- `angular-services` - injected data and state services.
- `angular-forms` - form controls and validation hosted by the component.
- `angular-routing` - route-driven components and resolvers.
- `angular-testing` - component contract and harness tests.
- `frontend-components`, `frontend-accessibility`, `frontend-feedback` - generic component, accessibility and state UX method.
- `typescript` - typed inputs, generics and strict template checking.

## External recommendations

`angular-official` is available conditionally (repository `angular/skills`, selector `angular-developer`). It is disabled by default, has no repository license metadata, and must be license-checked before use. Never install, copy or bundle it. First-party fallback: this skill and `angular.dev`.

## Sources

Checked 2026-12-08; all URLs returned HTTP 200 on that date.

- Angular components guide - https://angular.dev/guide/components
- Inputs and outputs - https://angular.dev/guide/components/inputs , https://angular.dev/guide/components/outputs
- Content projection - https://angular.dev/guide/components/content-projection
- Control flow - https://angular.dev/guide/templates/control-flow
- Deferred loading - https://angular.dev/guide/templates/defer
- Lifecycle - https://angular.dev/guide/components/lifecycle
- Host elements - https://angular.dev/guide/components/host-elements
- Change detection - https://angular.dev/guide/change-detection
- Angular version compatibility - https://angular.dev/reference/versions

Version caveats: current documentation is Angular v22 (site build v22.3.2), while the installed project may be older. Angular 22 requires TypeScript `>=6.0.0 <6.1.0` and RxJS `^6.5.3 || ^7.4.0`. Confirm the major before using signal inputs, built-in control flow or `@defer`.

## Reference map

- `references/components-and-templates.md` - input/output decision table, control-flow rules, projection and queries, host bindings and defer checklist. Load while designing or reviewing a component.
- `references/lifecycle-and-change-detection.md` - lifecycle timing, OnPush semantics under zone.js and zoneless, query timing and SSR-safe initialization. Load when a component does not update or initializes at the wrong time.
- `references/failure-modes.md` - input mutation, track/OnPush bugs, query timing, defer/SSR/accessibility failures and recovery. Load when debugging.
- `references/sources.md` - source table with versions, dates and caveats.
