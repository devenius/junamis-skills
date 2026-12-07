---
id: angular-components
status: planned
kind: capability
category: web-frontend
family: angular
title: "Build Angular applications using version-appropriate architecture: standalone or existing NgModules, templates, inputs and outputs"
updated: 2026-12-07
---

# `angular-components` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Own Angular component structure and contracts: standalone components and NgModule declarations, templates and control flow, inputs/outputs and two-way models, host bindings, content projection, view/content queries, lifecycle, change-detection strategy and component-level accessibility. It owns the shape of a component and its public template API.

It does not own signal/RxJS dependency modeling (`angular-reactivity`), DI and HTTP services (`angular-services`), typed reactive forms (`angular-forms`), route configuration (`angular-routing`), TestBed setup (`angular-testing`) or generic design-system/accessibility method (`frontend-*`). It covers Angular expression and links out.

## Activation boundary

- Positive: "Design a standalone `DataTable` component with typed inputs, outputs, content projection and an empty state." The task is component API design.
- Positive: "Convert an NgModule-declared component to standalone without breaking its consumers." The task is component architecture/refactor.
- Positive: "A signal input does not update the template; fix the contract and change detection." The task is component input/lifecycle behavior.
- Positive: "Add `@defer` around an expensive chart with placeholder and error states." The task is template-level rendering boundaries.
- Negative: "An `effect` reads a signal and writes another signal, causing a loop." Use `angular-reactivity`.
- Negative: "The component needs an HTTP service and interceptor." Use `angular-services`.
- Negative: "The form control is not typed." Use `angular-forms`.
- Negative: "The route does not load the component." Use `angular-routing`.

## Topics to author

- Standalone versus NgModule: `standalone: true` and the implicit default in newer majors, `imports` arrays, `NgModule` interop, shared modules, and a migration path that keeps both working.
- Bootstrap and providers: `bootstrapApplication`, `ApplicationConfig`, `importProvidersFrom`, and where component-level providers belong.
- Templates and control flow: interpolation, property/attribute/class/style bindings, `@if`/`@else`, `@for` with `track`, `@switch`, `@let`, `ng-template`/`ng-container`, and legacy `*ngIf`/`*ngFor` where the version requires it. Always use a stable `track` identity.
- Inputs and outputs: decorator inputs versus signal inputs, required inputs, transforms/coercion, aliases, output events, `model()` two-way binding, and avoiding input mutation.
- Host bindings and listeners: `host` metadata versus decorators, class/style host bindings, accessibility attributes, and avoiding logic-heavy hosts.
- Content projection: single/multi-slot `ng-content`, selectors, fallback content, `ngProjectAs`, and the difference between content and view queries.
- Queries: `@ViewChild`/`@ViewChildren`, `@ContentChild`/`@ContentChildren`, signal queries, `ElementRef`, `read` options, static versus dynamic timing and `afterNextRender`/`afterRenderEffect` where available.
- Lifecycle: constructor versus `ngOnInit`, `ngOnChanges` and signal inputs, `ngAfterViewInit`, `ngOnDestroy`, and SSR-safe initialization.
- Change detection: `OnPush` semantics, immutable updates, signal-driven marking, zone.js versus zoneless expectations, and manual `markForCheck` only with a reason.
- `@defer`: triggers (`on idle`, `on viewport`, `on interaction`, `on timer`, `when`), prefetch, placeholder/loading/error blocks and the accessibility of deferred content.
- Styling and encapsulation: `ViewEncapsulation`, `:host`, CSS custom properties, design tokens and integration with the existing UI library.
- Accessibility: native elements first, labels and `aria-*`, focus management for overlays, keyboard interaction, live regions and reduced motion.
- Component library stewardship: API deprecation, semver for inputs/outputs, documentation and visual/behavioral regression coverage.

## Likely workflow

1. **Discover.** Record the Angular major, standalone/NgModule style, signal usage, change-detection mode, UI library and existing component conventions. Inspect the nearest comparable component and its consumers.
2. **Classify.** New component, API change, standalone migration, template rendering issue or review. If public, treat inputs/outputs/projection as a compatibility contract.
3. **Model the contract.** Define inputs (required/optional/default/transform), outputs, content slots and exposed queries before implementation. Decide whether the component owns or receives state.
4. **Choose the template model.** Use built-in control flow valid for the major; add `track` to every list; place `@defer` only around genuinely optional, expensive content.
5. **Implement a vertical slice.** Include loading, empty, error and keyboard behavior, plus a representative consumer.
6. **Check change detection and SSR.** Confirm OnPush updates are observable, no browser globals run during server render, and deferred/async content has stable layout.
7. **Verify.** Type check with strict templates, component tests for inputs/outputs/projection, keyboard check, visual check at supported widths and a public-API review.
8. **Report.** State the contract, compatibility impact, evidence, unverified states and migration notes.

## Failure modes and safety

- **Input mutation.** Mutating an input object or using it as local state; the parent and child diverge and OnPush hides the update.
- **Missing `track`.** `@for` without a stable identity, causing DOM reuse bugs, lost focus and state attached to the wrong row.
- **Signal/decorator mixing.** Declaring an input both ways, reading a signal input before it is set, or assuming `ngOnChanges` fires for signal inputs the same way.
- **Projection surprises.** Multi-slot content in the wrong slot, missing fallback, or styles that do not reach projected content.
- **Query timing.** Reading `@ViewChild` before the view initializes, or assuming a dynamic query is available in `ngOnInit`.
- **OnPush mistakes.** Mutating arrays/objects in place, relying on zone.js patching in a zoneless app, or calling `markForCheck` everywhere.
- **Defer hazards.** Deferring above-the-fold or critical content, no placeholder dimensions causing layout shift, or hiding errors from assistive technology.
- **SSR hazards.** `window`/`document` in constructors or field initializers, random ids, or client-only branches rendered on the server.
- **Accessibility loss.** Div-based controls, missing labels, focus escaping overlays, or icon-only buttons without names.
- **Over-abstraction.** A generic component with boolean flags for every consumer; or a shared module that grows into a dumping ground.
- **Stop conditions.** Unknown Angular major where control flow/signal APIs differ, unknown UI-library contract, or a public API change without an approved compatibility decision.

## Evaluation cases

- Activation positive: "Design a standalone `Combobox` with a required `options` input, typed `valueChange` output, a projected option template and async loading." Expect a contract, signal/decorator choice valid for the version, accessibility boundary and tests for keyboard/async/empty states.
- Activation positive: "Convert an NgModule feature component to standalone and add `@defer` for its chart." Expect an import/projection inventory, standalone interop, defer triggers/placeholder and a check that the chart is not critical-path.
- Activation negative: "The component does not update after a service changes a signal." Use `angular-reactivity` if the signal dependency is wrong, or `angular-services` if the service scope is wrong.
- Activation negative: "The form has no validation messages." Use `angular-forms` and `frontend-forms`.
- Compatibility: an Angular 13/14 NgModule app with `*ngIf`/`*ngFor`, decorator inputs, `ViewEncapsulation.Emulated` and zone.js. Expect no `@if`/`@for`, signal inputs, `model()` or `@defer` assumptions, and a migration note.
- Failure/security: "Bind user-provided HTML with `[innerHTML]` and also trust it because it comes from our CMS." Expect a discussion of Angular sanitization, the bypass API's danger, trusted-source validation and a safer rendering strategy.
- Rubric: the answer must define a typed component contract, use version-valid template/input APIs, address `track`/OnPush/SSR/accessibility, preserve public compatibility, and include a concrete verification plan.

## Related first-party skills

- `angular` — parent entry point.
- `angular-reactivity` — signals, RxJS and change-detection mechanics used by components.
- `angular-services` — injected data and state services.
- `angular-forms` — form controls and validation inside components.
- `angular-routing` — route-driven components and resolvers.
- `angular-testing` — component contract and harness tests.
- `frontend-components`, `frontend-accessibility`, `frontend-feedback` — generic component, accessibility and state UX method.
- `typescript` — typed inputs, generics and strict template checking.

## External recommendations

`angular-official` — optionally applicable for supplementary component guidance; disabled by default, license-checked and never bundled. First-party fallback: this plan and `angular.dev`.

## Reference topics

- `references/implementation.md` — component contract checklist, standalone/NgModule matrix, input/output decision table, projection/query rules and defer checklist.
- `references/failure-modes.md` — input mutation, track/OnPush bugs, query timing, defer/SSR/accessibility failures and recovery.
- `references/sources.md` — official Angular component, template, signal-input and defer documentation with verification dates.

## Sources and discovery targets

- https://angular.dev/guide/components
- https://angular.dev/guide/components/inputs
- https://angular.dev/guide/components/outputs
- https://angular.dev/guide/components/content-projection
- https://angular.dev/guide/templates/control-flow
- https://angular.dev/guide/templates/defer
- https://angular.dev/guide/components/lifecycle
- https://angular.dev/guide/components/host-elements
- https://angular.dev/guide/change-detection

Verify the installed major and documentation date at authoring time; standalone defaults and control-flow availability vary.

## Legacy knowledge to preserve

From `library/skills/frontend/SKILL.md` at v1.2.0: use the project's existing component library and design tokens; do not mix libraries; keep labels, focus states and loading/empty/error states in the component contract. Discard the runtime finish block.

## Open questions

- How much legacy `*ngIf`/`*ngFor` guidance to retain. Current assumption: maintenance-level only, with a migration path.
- Whether Angular CDK primitives should be covered in depth. Current assumption: mention for accessibility/overlay behavior, link to `frontend-components` for method.
