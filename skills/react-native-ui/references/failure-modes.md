# Failure modes and diagnostics

## When to load this reference

Load when a layout, gesture or accessibility change regresses, or when you need to report what you could not verify.

## Diagnostic table

| Symptom | First suspicion | Next probe |
|---|---|---|
| Child collapses or does not fill | `flex: 1` under an unbounded parent; missing parent size | Check each ancestor's height/flex; add `contentContainerStyle={{ flexGrow: 1 }}` |
| Text overflows a row | Row does not constrain text | Wrap text in `flexShrink: 1`; add `numberOfLines` |
| Clipped CTA with long translation | Fixed height + large font | Use `minHeight`, allow wrap, or truncate accessibly |
| Bottom bar under keyboard | Missing keyboard inset | `KeyboardAvoidingView` + safe-area insets |
| Bottom bar under home indicator | Hardcoded height | `useSafeAreaInsets().bottom` |
| Row state lost on update | Index key | Stable `keyExtractor` |
| Swipe row blocks scroll | Pan captures all touches | `activeOffsetX`, `Gesture.Race`/`Simultaneous`, test vertical scroll |
| Edge-back broken | Custom pan over the screen edge | Coordinate with native gesture; don't capture the edge |
| Screen reader reads button three times | Nested accessible elements | Group or split intentionally; one name per control |
| Reader reaches content behind modal | Background not hidden; no modal semantics | `accessibilityViewIsModal` / `no-hide-descendants`; trap focus |
| Looks right on iOS, wrong on Android | iOS-only component or default | `Platform.select` or a platform file with a real fallback |
| Icon button silent | No label or role | Add `accessibilityRole="button"` and `accessibilityLabel` |

## Web-CSS traps

- Expecting margin collapsing.
- Expecting `flexDirection: row` by default.
- Expecting `flexShrink: 1` by default.
- Using `display: grid` or `float`.
- Assuming `%` heights work without a sized ancestor.

## Version-dependent notes

- `position: 'static'` and percentage `gap` are New Architecture features in current RN; verify on the installed version.
- Gesture Handler, Reanimated and Safe Area APIs change across majors; read the installed version's docs.
- FlashList v2 requires the New Architecture.

## Reporting unverified UI work

State the primitive chosen, the configurations tested, and the gaps:

```
Screen: ProductCard row on the home feed.
Tested: iPhone SE (small width, max font scale, light/dark),
  Pixel emulator (max font scale, TalkBack) - row wraps, button labeled.
Not tested: RTL Arabic layout, iPad, VoiceOver on a physical device.
Risk: truncation policy on very long German titles is unconfirmed.
```

Never claim visual parity or accessibility conformance without device evidence.
