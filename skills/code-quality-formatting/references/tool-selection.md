# Tool selection: Prettier 3 vs Biome 2

## When to load this reference

Load when a project has no formatter, has both, or is deciding whether to replace one. This file compares ownership models, not benchmarks; measure speed in the actual repository.

## The two tools at a glance

| Dimension | Prettier 3 | Biome 2 |
|---|---|---|
| Scope | Multi-language formatter with a plugin ecosystem | One Rust toolchain: formatter, linter, assist/import sorting |
| Language breadth | Very broad, including framework and template plugins | Broad for web languages; check the current language list for your file types |
| Config model | One config resolved upward from each file | `biome.json`/`biome.jsonc`, `extends`, nested configs, overrides |
| Ignore model | `.prettierignore` (gitignore syntax) plus `.gitignore` | `files.includes`; `.gitignore` only with VCS integration |
| Editor integration | Official and third-party extensions | Official LSP and extensions |
| Migration path | Nothing to migrate into | `biome migrate prettier|eslint|stylelint` |
| Main risk | Formatter/linter stylistic overlap | Assuming migration preserves every ESLint rule |

Version anchors at the check date: Prettier 3.10.2 and Biome 2.6.10. Do not assume an option or command from another major.

## Decision questions

Answer these in order:

1. **Which file types must be formatted?** If the answer includes languages or embedded syntax that only a Prettier plugin handles, keep Prettier for those types. Biome can still own JS/TS/JSON/CSS if the boundary is explicit.
2. **Is lint also moving?** Biome's value is one binary and one config for format + lint + assist. If ESLint stays, the benefit is smaller and the overlap must still be managed.
3. **Is there an existing Prettier configuration with years of tuned options?** Migration writes options explicitly, but parity is not guaranteed. Budget a parity pass.
4. **Is editor latency a real complaint?** Biome is typically faster, but confirm on the repository before making it the reason.
5. **How large is the pending reformat?** A whole-repo reformat is a review and blame cost regardless of tool.
6. **What is the exit cost?** Prettier config is small and portable; a Biome config mixes formatting and lint policy, so separate them mentally.

## Mixed ownership

Mixed ownership is acceptable only when each file type has exactly one owner:

```jsonc
// conceptual boundary, not a complete config
// Biome owns JS/TS/JSON/CSS
// Prettier owns Markdown and template languages via its plugins
```

Rules for a mixed setup:

- Document the boundary in the repo (for example in the formatter config or contributor docs).
- Make ignore patterns of each tool exclude the other's files.
- Never let both run in the same hook or save action.
- Verify with a sample file of each type that only one tool changes it.

If the boundary cannot be stated in one short list, choose one tool.

## Monorepos

- One root config is the default; per-package overrides should be narrow and justified.
- Biome supports nested configs and `extends`; Prettier resolves the nearest config, so a stray package-level `.prettierrc` silently changes behavior.
- Shared configs can be published as packages, but pin the version that consumes them.
- Workspace-level scripts should run the formatter from the root so ignore paths resolve consistently.

## Anti-patterns

- Adding Biome "to try it" while Prettier still runs on save.
- Choosing a tool because a blog post reported a benchmark.
- Migrating lint and format in one unreviewable change.
- Keeping two configs "for compatibility" with no documented owner.
- Assuming a plugin is unnecessary because the extension is `.tsx`.
