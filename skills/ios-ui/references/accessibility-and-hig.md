# Accessibility and HIG

Load when an interface must be usable with assistive technology or follow Apple platform conventions.

## Accessibility is part of correctness

The four principles: perceivable, operable, understandable, robust. On iOS the practical tools are VoiceOver, Voice Control, Dynamic Type, Switch Control, Reduce Motion, Increase Contrast, Differentiate Without Color, and captions/audio descriptions for media.

## Dynamic Type

- Use semantic styles: `.body`, `.headline`, `.title2`, `.caption`.
- Use `.font(.body)` rather than `.system(size: 17)`.
- Never fix a row height for text; let it grow.
- `.dynamicTypeSize(...DynamicTypeSize.accessibility5)` only to clamp deliberately, with a reason.
- `@ScaledMetric` for spacing or icon sizes that must scale.
- Test at least the default and AX5; use the Xcode Environment Overrides.

```swift
Text("Order total")
    .font(.headline)
    .fixedSize(horizontal: false, vertical: true)
```

## VoiceOver

```swift
HStack {
    Image(systemName: "shippingbox")
    Text("Shipped")
    Text("2 items")
}
.accessibilityElement(children: .combine)
.accessibilityLabel("Shipped, 2 items")
.accessibilityAddTraits(.isStaticText)
```

- Every interactive control needs a label. Icon-only buttons need `.accessibilityLabel`.
- Values for sliders/progress: `.accessibilityValue`.
- Hints for non-obvious actions; do not put instructions in every label.
- Headers: `.accessibilityAddTraits(.isHeader)` for rotor navigation.
- Decorative images: `.accessibilityHidden(true)` or `Image(decorative:)`.
- Group rows that read as one unit; keep separate elements when actions differ.
- Custom gestures must have an accessible alternative (actions rotor, buttons).
- Test focus order with the VoiceOver rotor; `.accessibilitySortPriority` when needed.
- `accessibilityIdentifier` is for UI tests; it does not replace a label.

## Contrast and color

- Meet at least WCAG AA contrast (4.5:1 for normal text, 3:1 for large text and UI components). Apple's HIG has its own guidance.
- Do not convey status by color alone; add text, icon or shape.
- Support Dark Mode and Increase Contrast; use semantic colors and asset catalog variants.
- Check placeholder text, disabled states and overlays.

## Reduce Motion

```swift
@Environment(\.accessibilityReduceMotion) private var reduceMotion
withAnimation(reduceMotion ? nil : .spring) { showDetail.toggle() }
```

Provide a crossfade or instant state change. Avoid parallax, autoplaying motion and large spatial transitions in essential flows.

## Voice Control and Switch Control

- Labels must match visible text (Voice Control speaks what it sees).
- Every control reachable by name.
- Custom canvases need accessible elements for each action.

## HIG essentials

- Use system controls and navigation patterns where they exist.
- Respect safe areas, the home indicator and the status bar.
- Touch targets at least 44×44 points.
- Use SF Symbols for familiar actions, with text labels where meaning is unclear.
- Provide clear feedback for actions: progress, success, error.
- Support the back gesture and standard dismissal.
- Design for iPad and Mac if the app runs there, or explicitly restrict.
- Avoid custom onboarding walls for standard permissions; explain in context.
- Localize and follow the platform's date/number formats.

## Content and copy

- Plain language, specific errors, actionable empty states.
- Do not blame the user.
- Confirm destructive actions and name what will be lost.
- Do not use placeholder lorem ipsum in a shipped build.

## Media

- Captions for video, transcript where possible.
- Audio descriptions for visual-only content.
- Alt text for meaningful images.

## Testing with assistive technology

1. Enable VoiceOver (Settings → Accessibility, or the Accessibility Inspector).
2. Swipe through the screen; check labels, order and actions.
3. Try the rotor for headings, links and form controls.
4. Turn on the largest text size and repeat the main flow.
5. Enable Reduce Motion and Increase Contrast.
6. Use Voice Control to operate the main actions.
7. Run Accessibility Inspector's audit if available.

Automated audits catch some issues; they do not replace a real screen-reader pass.

## Accessibility declarations at submission

App Store Connect asks which features the app supports (VoiceOver, Voice Control, Larger Text, Dark Interface, Differentiate Without Color, Sufficient Contrast, Reduced Motion, Captions, Audio Descriptions). Answer from verified behavior, not intent.

## Common mistakes

| Mistake | Fix |
|---|---|
| Icon button with no label | `.accessibilityLabel("Delete")` |
| One giant element for a whole form | Keep fields separate; group only where it helps |
| Color-only validation | Add text and icon |
| Fixed 44pt row | Allow growth |
| Custom sheet with no dismiss action | Respect the gesture and add a button |
| Animation that cannot be disabled | Read Reduce Motion |
| Placeholder as the only label | Add a visible or accessible label |
| Testing only on the simulator | VoiceOver behavior differs; test on device |
