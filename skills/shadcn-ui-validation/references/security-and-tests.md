# Security and tests

## When to load this reference

Load when copied registry code or its dependencies need review before merge, when designing the test matrix and CI evidence for shadcn/ui components, or when deciding what a component test, visual diff or accessibility scan actually proves.

## Treat copied code as first-party code

The registry CLI validates that an item is schema-valid JSON. It does not execute the item, and it does not prove the source is safe. Once copied, the component is part of the application and inherits its trust boundary.

Review every new or changed file for:

| Area | What to look for |
|---|---|
| Network | Unexpected `fetch`, `axios`, WebSocket, image beacons, analytics or third-party hosts |
| Execution | `eval`, `new Function`, dynamic import of remote code, string-built scripts |
| HTML sinks | `dangerouslySetInnerHTML`, `innerHTML`, raw HTML props, markdown renderers |
| URL and redirect | Unvalidated `href`/`src`, `javascript:` or unexpected `data:` schemes, open redirects |
| Secrets | `process.env` reads, tokens in client code, keys in examples or comments |
| Storage | Reading cookies, `localStorage` or session data beyond the component's purpose |
| Authorization | Hidden UI treated as permission; server code without an authorization check |
| File and env | `envVars` asking for production credentials; writes outside the project |
| Obfuscation | Encoded strings, unusual minified blobs, unexplained binary assets |

Report a finding with file, line, sink, input path and impact. Do not "fix" a suspicious item by silently deleting the evidence; preserve the diff and the source version.

## Dependency review

1. Compare `package.json` and the lockfile before and after the install.
2. Confirm each added package is the expected library, spelling and scope. Check for typosquats and unexpected forks.
3. Confirm the version is constrained and the lockfile records integrity metadata.
4. Check whether the project already has a library for the same role. Duplicate primitives, icons or styling helpers increase surface area.
5. Check the license and attribution, especially for redistributed items.
6. Use the project's audit/advisory tooling and record the result. Reachability and exploitability are separate questions from "a scanner reported it."
7. Defer SBOM, provenance, signing, SLSA and vulnerability triage to `security-supply-chain`.

Do not add a package just to satisfy a copied import without reviewing why the item omitted it. An unlisted dependency is an item defect.

## Test layers

| Layer | Proves | Does not prove |
|---|---|---|
| Type-check | Imports, prop shapes and exported types agree | Runtime behavior |
| Lint | Project conventions and some unsafe patterns | Accessibility or correctness |
| Unit/schema | Validation rules and pure helpers | Rendered component behavior |
| Component | Rendered output, events, states and keyboard via the public interface | Real server, network or browser APIs |
| Integration | Form/server contract, error mapping and draft preservation | Visual layout in a real browser |
| End-to-end | A user completes a flow in a browser | Every variant or assistive-technology path |
| Visual | Geometry and color at a fixed state | Keyboard, semantics or logic |
| Accessibility scan | A subset of DOM and naming rules | Focus order, comprehension or AT output |
| Manual keyboard/AT | Operability and announcements in a real environment | Unsupported browsers or combinations |

No single layer is sufficient. State which layers ran and which did not.

## Test matrix

At minimum, for each affected component:

- public variants, sizes and states;
- controlled and uncontrolled modes where supported;
- keyboard activation, arrow/Home/End/Escape where the pattern requires;
- focus visibility, focus containment and focus return;
- form label, description and error association;
- pending, disabled, loading, empty, error and success states;
- light and dark themes, narrow width, 200% zoom and RTL where supported;
- one server failure and one retry path for anything that submits.

Use role and accessible-name queries. Avoid asserting internal class strings, `data-slot` values or DOM structure unless the test is explicitly a contract test for that attribute.

## CI gates

A practical gate for a shadcn/ui change:

1. install from the lockfile;
2. type-check;
3. lint/format check;
4. build;
5. unit and component tests;
6. accessibility scan on the component stories or pages;
7. visual regression for the agreed states;
8. a smoke test of one real flow when the change touches forms, overlays or routing.

Keep manual keyboard and assistive-technology checks in the release checklist. Do not represent an automated scan as a full audit.

Pin the browser, fonts and test data for visual jobs. Quarantine flaky tests with an owner and a date; do not normalize retries until the suite is meaningless.

## Evidence to record

- commit and branch;
- shadcn CLI, primitive, Tailwind and framework versions;
- registry item, tag or SHA;
- commands run and their results;
- components, states, themes and viewports covered;
- browser and assistive-technology versions;
- visual baselines added or updated and why;
- dependency and license review outcome;
- unverified paths, known failures and the risk owner.

## Failure patterns

| Symptom | Cause | Fix |
|---|---|---|
| Green tests, broken UI | Tests assert implementation details | Test role, name, state and visible outcome |
| Accessibility scan green, keyboard broken | Scanner scope is limited | Add keyboard and focus checks |
| Visual suite flaky | Fonts, animation or data unstable | Pin the environment and mask only what is truly unstable |
| Security review skipped for a block | Treated as "official" and therefore trusted | Review copied code and dependencies regardless of source |
| Dependency added without review | Build error fixed by installing | Inspect the item and dependency; reject or pin deliberately |
| Test uses production data | Convenience fixture | Use synthetic data and test accounts |
| Upgrade test only checks the default state | Matrix too narrow | Add each affected variant and state |
| Report claims "tested" without versions | No evidence record | Record commands, tools, browsers and AT |

## Sources

- shadcn/ui, *React Hook Form*, accessed 2026-12-07. <https://ui.shadcn.com/docs/forms/react-hook-form>
- shadcn/ui, *Registry: Getting Started*, accessed 2026-12-07. <https://ui.shadcn.com/docs/registry/getting-started>
- shadcn/ui, *Registry: Registry Health*, accessed 2026-12-07. <https://ui.shadcn.com/docs/registry/health>
- shadcn/ui, *CLI*, accessed 2026-12-07. <https://ui.shadcn.com/docs/cli>
- shadcn/ui, *components.json*, accessed 2026-12-07. <https://ui.shadcn.com/docs/components-json>
- W3C, *WCAG 2.2*, Recommendation 12 December 2024; accessed 2026-12-07. <https://www.w3.org/TR/WCAG22/>
- W3C WAI, *ARIA Authoring Practices Guide (APG)*, accessed 2026-12-07. <https://www.w3.org/WAI/ARIA/apg/>
