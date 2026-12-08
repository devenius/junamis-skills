# Release checklist

## When to load this reference

Load when preparing a release candidate, assembling a submission packet, or reviewing whether a release is actually ready.

## 1. Authority and scope

- Who owns the App Store Connect and Play Console accounts? Name them.
- Who owns the signing material? The agent does not touch production keys.
- Is this a preparation task, an internal/preview build, or a production submission?
- What is the previous shipped version on each platform?

If any answer is unknown, stop and record it.

## 2. Content freeze

- Commit/tag to ship, and the branch it came from.
- Feature list, known issues, and anything intentionally disabled by flag.
- Marketing version and build/version code for each platform, and how they were incremented.
- Changelog and support briefing.

## 3. Configuration gates

Check inside the built artifact, not only the source:

- [ ] Bundle identifier / application ID correct for production.
- [ ] Environment endpoints are production (no staging, no sandbox payment provider).
- [ ] Debug menus, dev clients and verbose logging are off in the release profile.
- [ ] Icons, splash and store screenshots match the shipped UI.
- [ ] Deep-link domains and URL schemes verified (universal/app links associated).
- [ ] Privacy/permission declarations match actual behavior.
- [ ] Export-compliance / encryption answer is accurate.
- [ ] Account deletion available if the app creates accounts.
- [ ] `targetSdk` meets Play's current requirement; iOS SDK meets Apple's current upload requirement.

## 4. Build evidence

- Release build from a clean checkout with the pinned toolchain and lockfile.
- Artifact checksum, build hash and (redacted) build log.
- Symbol upload for crash reporting configured.
- Signing profile reference recorded (not the secret).

## 5. Upgrade and smoke matrix

- [ ] Install the previous store version, upgrade to the candidate, verify data and session survive.
- [ ] Fresh install.
- [ ] Offline start and offline write.
- [ ] Denied permission path.
- [ ] Push notification entry and deep link (cold and warm).
- [ ] Account deletion.
- [ ] Smallest supported screen, largest font, both themes.
- [ ] Accessibility spot check with a screen reader.
- [ ] Crash-free session check on the candidate.

Record exact device, OS and build for each row. A simulator result is labeled as such.

## 6. Submission packet

- Listing text, screenshots, promo assets.
- Review notes: what the app does, how to exercise gated features, demo account process without production data.
- Privacy answers and data-safety form, derived from `mobile-security`'s inventory.
- Age rating and tracking answers.
- Rollout percentage plan with halt criteria and the owner who can halt.
- Support and on-call contact for the monitoring window.

## 7. Owner sign-off

The owner signs with production credentials, uploads/submits, and controls the rollout. The agent's job ends at a reviewed packet and may resume for monitoring or forward-fix preparation.

## 8. Post-release

- Monitor crash-free sessions, ANR/launch failures, support volume and key funnels.
- Compare against halt criteria.
- If breached: halt, disable via flag, mitigate server-side, or prepare a forward fix.
- Never report a release as "live" or "approved" without the owner's evidence.
