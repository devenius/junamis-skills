# Selecting the right skill

This family has one entry point and two capabilities. Cross-domain skills cover the rest. The goal is the smallest skill that can finish the task without restating another skill's guidance.

## Decision procedure

1. **Is there a Storybook project?** Look for `.storybook/`, a `storybook` dependency, or `*.stories.*` files. If not, this family does not apply.
2. **What is the artifact?** A story file, a configuration/build, a published site, a component decision, a test-strategy decision, or an accessibility fix.
3. **Narrow to one owner.** Use the table. If two owners seem necessary, split the task into its two artifacts and sequence them.
4. **Check version fit.** The answer may depend on the Storybook major; if the version is unknown, the first task is discovery.

## Routing table

| Artifact | Primary skill | Why |
|---|---|---|
| New or refactored story file | `storybook-stories` | CSF, args, argTypes, decorators, play |
| Flaky or weak interaction test | `storybook-stories` | Assertions and determinism live in the story |
| Story needs a provider or theme | `storybook-stories` | Decorators and parameters |
| `main.ts` / `preview.ts` edit | `storybook-operations` | Workshop configuration |
| Addon install or incompatibility | `storybook-operations` | Dependency and config layer |
| Builder choice or migration | `storybook-operations` | Vite/Webpack/Rspack integration |
| Static build or publish | `storybook-operations` plus `devops-deployment` | Artifact production, then hosting |
| CI test job | `storybook-operations` plus `devops-ci-cd` | Storybook command, then pipeline |
| Component variants and props | `frontend-components` | Component API design |
| Visual baseline or diff policy | `testing-visual` | Evidence method |
| Accessibility remediation | `frontend-accessibility` | Implementation, not detection |
| React/Vue/Svelte behavior | matching framework skill | Framework semantics |
| Framework unit/component runner | `react-testing`, `vue-testing`, `svelte-testing` | Runner configuration and idioms |
| Test portfolio | `testing` | Strategy and risk |
| Full user journey | `testing-end-to-end` | E2E scope |

## Family versus capability

Load the family entry (`storybook`) when the task is broad, the technology is not yet identified, or you must decide between children. Load a capability when the artifact is already clear. Do not load both children "just in case"; each has its own context cost and workflow.

Do not load a cross-domain skill merely because it is related. A story that needs a router decorator does not need the whole frontend family; it needs the framework skill if the router API is the question, and otherwise just the decorator.

## Version-sensitive routing

- CSF 4 is Storybook 11+. A CSF 3 project can still use the stories capability, but examples must be translated to the installed format.
- The Vitest addon requires a Vite-based framework. A Webpack project routes the test setup through `storybook-operations` with a compatibility decision, not a blind addon install.
- `@storybook/test` is legacy; newer projects import from `storybook/test`. Check what the project actually has.
- A11y addon parameters differ between majors; read the installed addon's docs.

## Handoff checklist

When passing from the family to a child, state:

- Storybook and framework package versions;
- builder;
- story format in use;
- the artifact the user wants;
- what has already been verified;
- which sibling owns the rest.
