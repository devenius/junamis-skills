# Suppressions and the disable budget

A suppression is a promise to revisit. Without an owner and a count, it becomes a permanent mute.

## Two mechanisms

| Mechanism | Scope | Stored in | Applies to |
|---|---|---|---|
| Inline comments (`eslint-disable`, `eslint-disable-next-line`, `eslint-disable-line`) | Line, block or file | Source | Any rule |
| Bulk suppressions (`eslint-suppressions.json`) | File and rule | A committed JSON file | Only rules set to `error` |

Bulk suppressions exist so a legacy codebase can enable a rule immediately: the tool records the existing violations and new ones fail. It is a baseline, not an excuse.

## Inline policy

Allowed:

- A verified false positive, with evidence.
- A deliberate exception where the cost of complying exceeds the risk, with a reason.
- Generated code that cannot be ignored at the file level.

Not allowed:

- A bare `// eslint-disable` with no rule.
- File-wide disables to hide one line.
- Disabling a security rule without the security owner's written risk acceptance.
- A disable with no expiry or ticket.

Preferred shape:

```ts
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- third-party type has no generic; ABC-123
```

## Bulk suppressions workflow

1. Enable the rule at `error`.
2. Run `eslint --fix --suppress-all` (or `--suppress-rule <name>`) so fixable violations are fixed first.
3. Commit `eslint-suppressions.json` and review it as code.
4. Keep `--prune-suppressions` in the burn-down step; unused suppressions cause a non-zero exit by design.
5. Use `--pass-on-unpruned-suppressions` only in a temporary migration window, never permanently.
6. Set a cap and a burn-down target per directory or rule.

`--suppressions-location` must be passed both when creating and when running, or ESLint will not find the file.

## Budget

Track and publish:

- total suppressions;
- suppressions per rule;
- new suppressions in the last release;
- the cap and the remaining headroom.

Fail the check when the cap is exceeded, and require an explicit, reviewed increase. A budget that is raised whenever it is hit is not a budget.

## Reviewing a suppression diff

- Is the rule named?
- Is the reason real, or a restatement of the error?
- Is the scope as narrow as possible?
- Is there an owner and a removal condition?
- Would fixing the cause be cheaper than keeping this?

## Anti-patterns

- Regenerating the baseline to make CI green without reading the diff.
- A directory-wide ignore for a noisy plugin.
- Suppressing a rule for everyone because one framework file needs it; scope to that file.
- Keeping a disable after the code changed so it now hides a different violation.
- Treating `warn` as a suppression mechanism; it hides nothing from `--max-warnings 0` but trains people to ignore output.

## Pruning

Run on a schedule:

1. Remove suppressions for code that was deleted or fixed.
2. Re-run the rule on the files still suppressed and re-triage.
3. Close expired tickets.
4. Report the reduced count in the changelog.

A suppress-and-forget policy is indistinguishable from disabling the rule.
