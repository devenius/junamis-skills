# Failure modes

## When to load this reference

Load when a design system is inconsistent, unmaintainable or ignored, and you need to diagnose the cause and choose a recovery path.

## Symptoms and causes

| Symptom | Likely cause | Recovery |
|---|---|---|
| Everyone uses different colors | Only a palette exists, no semantic layer | Add semantic tokens, migrate consumers |
| Same decision, many names | No naming convention or review | Choose canonical names, alias the rest, deprecate |
| A component looks off after a theme change | Component token bypasses the semantic layer | Repoint to semantic tokens |
| "We have a design system" but product code ignores it | No adoption path or no docs | Improve docs and tooling, add lint, measure |
| Variant list is huge | Color or team-specific variants | Collapse to orthogonal axes, use tokens |
| Design and code disagree constantly | Two unowned sources of truth | Name the authoritative source, add drift checks |
| Rename broke many apps | Breaking change with no window | Restore alias, publish migration note |
| Token build is flaky | Unpinned toolchain or hand-edited output | Pin versions, mark generated output, validate in CI |
| Contrast regressions ship | Tokens tested in isolation, not as pairs | Test foreground/background pairs, per theme |
| Docs describe an older version | Hand-written docs | Generate docs from the token source |

## Common mistakes

- **Starting from components, not decisions.** A pile of pretty components without tokens re-creates the inconsistency one layer up.
- **Tokenizing everything.** Not every value is a decision. One-off illustration colors do not need semantic tokens.
- **Naming by value.** `gray-100` as a semantic token becomes wrong the moment it is used on a dark surface.
- **Treating a library as a system.** Adopting a component library gives you components; it does not give you governance, documentation or a source of truth.
- **No deprecation path.** Deletions without a window teach teams to fork instead of migrate.
- **Measuring activity, not adoption.** Releases and token counts say nothing about whether products use the system.

## Drift triage

When design and code disagree:

1. Identify the specific token or component and the exact values.
2. Check which artifact is documented as authoritative.
3. Determine whether the difference is intentional (platform override, theme) or accidental.
4. Record the decision and update the non-authoritative artifact.
5. If the disagreement is systemic, fix the process, not just the value.

## Reporting blocked work

Stop and report when:

- the source of truth cannot be determined;
- the token format or toolchain version is unknown;
- a rename has consumers you cannot enumerate;
- contrast of a required pairing cannot be verified.

State what was checked, what was assumed, and what is needed to continue. Never claim a system is consistent because you inspected one theme.
