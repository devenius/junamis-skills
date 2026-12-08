# Selection and composition

## When to load this reference

Load when choosing between the SvelteKit children and cross-domain skills, when a plan loads too much, or when reviewing whether a task belongs to the family at all.

## Selection procedure

1. **Name the outcome.** "Users can reset their password", not "do forms".
2. **Locate the concern.** Which layer changes: route structure, UI composition, server data/mutation, rendering mode or delivery?
3. **Pick one primary child.** The concern that owns the outcome.
4. **Add a second child only if a distinct concern is unavoidable.** Example: a password reset needs `sveltekit-frontend` for the form UI and `sveltekit-rendering` only if the route's render mode must change.
5. **Add cross-domain skills for method, not for technology.** `frontend-accessibility` for the a11y standard, `testing` for strategy, `devops-deployment` for rollout.
6. **Write down rejections.** For each adjacent skill, one line on why it is not loaded.

## Child matrix

| Task | Primary | Optional second | Usually not |
|---|---|---|---|
| Build a settings page with nested layouts | `sveltekit-frontend` | `sveltekit-backend` if it mutates | `sveltekit-deployment` |
| Decide whether a marketing route can be static | `sveltekit-rendering` | `sveltekit-deployment` for adapter limits | `sveltekit-frontend` |
| Add a webhook endpoint | `sveltekit-backend` | `sveltekit-deployment` for platform secrets | `sveltekit-frontend` |
| Switch from adapter-auto to adapter-node | `sveltekit-deployment` | `sveltekit-rendering` if modes change | `sveltekit-frontend` |
| Stale list after a form submit | `sveltekit-rendering` | `sveltekit-frontend` for the UI | `sveltekit-deployment` |
| Hydration mismatch in a layout | `sveltekit-frontend` | `sveltekit-rendering` if SSR/CSR is the cause | `sveltekit-backend` |
| Full-stack feature across all layers | `sveltekit` (family) | The two or three children it actually needs | All four by default |

## Composition with adjacent families

- `svelte` and `svelte-*`: component contracts, runes, stores and reactivity. SvelteKit owns the route and data integration, not Svelte syntax.
- `frontend` and `frontend-*`: layout, forms, feedback, accessibility, design systems. Do not restate shared UI method in a Kit skill.
- `testing` and `testing-*`: strategy, fixtures, mocking policy, CI. The Kit child adapts the harness.
- `devops-*` and `networking-*`: infrastructure, rollout, DNS, TLS. `sveltekit-deployment` owns adapter and environment output.
- `backend` and `backend-*`: service design, validation, data access. SvelteKit is the caller.
- `authentication-authorization` and `security`: policy and threat modeling beyond where the check is placed.
- `typescript`: route, param and payload typing mechanics.

## Anti-patterns

- Loading all four children for a one-file change.
- Loading the family and a child for the same concern.
- Copying Svelte reactivity or generic frontend rules into a Kit skill.
- Treating `related` as a transitive dependency.
- Adding `sveltekit-rendering` because a page has HTML; add it when a render mode decision is real.
- Adding `sveltekit-deployment` because the app will eventually ship; add it when the target constrains the change.
