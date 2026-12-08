# Coverage: providers, inclusion and thresholds

Coverage is a diagnostic. It tells you which lines ran, not whether a test can catch a bug.

## Providers

| Provider | How | Notes |
|---|---|---|
| `babel` (default) | Instruments via Babel | Branch counts differ from V8 |
| `v8` | Uses V8's native coverage | Can differ on branches and on source maps |

The same suite can report different percentages per provider. Do not compare a V8 number with a Babel number, and do not chase a provider change to raise the figure.

## Inclusion

```
collectCoverageFrom: [
  'src/**/*.{ts,tsx}',
  '!src/**/*.d.ts',
  '!src/generated/**',
],
coveragePathIgnorePatterns: ['/node_modules/'],
```

- `collectCoverageFrom` decides which *untested* files appear at all. Without it, only files a test imported are counted, which flatters the number.
- Negated globs are applied in order; a later positive pattern can undo an earlier exclusion.
- Exclude generated code, vendored code and type declarations with a reason. Do not exclude `src/auth/*` because it is hard to test.

## Thresholds

```
coverageThreshold: {
  global: { branches: 80, functions: 80, lines: 80, statements: 80 },
  './src/core/': { branches: 95 },
},
```

- Positive numbers are minimum percentages; negative numbers are maximum uncovered counts.
- Per-glob/path thresholds let you hold critical modules higher than the global bar.
- A threshold met by excluding risk is worse than none.

## Reporters

Defaults are `clover`, `json`, `lcov`, `text`. Add `text-summary` for the console, or tuple options such as `['text', { skipFull: true }]`. Upload `lcov` to your CI's coverage viewer rather than trusting a badge.

## Interpreting honestly

- Lines executed ≠ branches covered ≠ behaviour verified.
- Look at the uncovered lines in the riskiest files, not the total.
- Combine coverage with a mutation-style check for critical logic: break the code and see whether a test fails.
- Record the provider, the included file set and the exclusions whenever you report a number.

## CI versus local drift

Common causes: a different `collectCoverageFrom`/`roots`, a different provider, platform-specific paths, or tests skipped in one environment. Compare the resolved config (`--showConfig`) and the per-file table, not just the percentage.
