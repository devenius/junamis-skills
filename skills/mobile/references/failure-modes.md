# Failure modes

A cross-platform defect catalogue. Each entry: symptom → likely cause → diagnosis → recovery.

## Wrong framework assumptions

- **Symptom:** advice that works on one stack fails on another.
- **Cause:** React Native habits applied to Flutter/native, or Expo config assumed in a bare project.
- **Diagnosis:** read the manifests and lockfiles; confirm the build mode.
- **Recovery:** restart discovery, then load the matching framework family.

## Permission and privacy defects

- **Symptom:** crash on first use, store rejection, or a prompt at launch.
- **Cause:** missing usage description, undeclared permission, request without context, store declaration mismatch.
- **Diagnosis:** compare manifest/Info.plist/config plugin output with the store declaration.
- **Recovery:** add the description, request at the point of use, handle denial, and escalate legal questions rather than guessing.

## Insecure local state

- **Symptom:** token or PII in plain storage, logs, screenshots or backups.
- **Cause:** key-value storage used for secrets, verbose logging, missing secure-field flags.
- **Diagnosis:** inspect storage files, log output and backup exclusion.
- **Recovery:** move to Keychain/Keystore-backed storage, redact logs, treat exposure as a rotation event.

## Offline lies

- **Symptom:** "saved" data disappears after force-quit or reconnect.
- **Cause:** in-memory queue, success shown before durability, non-idempotent retries.
- **Diagnosis:** kill during a save; inspect the queue and server records for duplicates.
- **Recovery:** persist first, use operation IDs, surface pending/failed states.

## Unbounded rendering

- **Symptom:** jank, memory growth, slow lists.
- **Cause:** non-virtualized lists, full-resolution images, animation on the JS thread.
- **Diagnosis:** profile before and after; count mounted cells.
- **Recovery:** virtualize, downscale images, move animation off the critical path.

## Layout and keyboard defects

- **Symptom:** CTA hidden by keyboard, content under the notch, overlap at large text.
- **Cause:** hard-coded insets, fixed heights, no keyboard-aware scroll.
- **Diagnosis:** reproduce at the smallest screen, largest font scale, keyboard open.
- **Recovery:** use safe-area and text-scaling primitives; let containers grow.

## Navigation defects

- **Symptom:** wrong back target, duplicate screens, login loop.
- **Cause:** stack not reset at auth transitions, link events replayed, return path trusted blindly.
- **Diagnosis:** draw the route graph; test cold and warm start.
- **Recovery:** deduplicate intents, reset on auth change, allowlist return paths.

## Release defects

- **Symptom:** can't submit, wrong version, bad rollout.
- **Cause:** stale target API, wrong signing identity, non-monotonic version code.
- **Diagnosis:** read the store console error and the build metadata.
- **Recovery:** stop; the owner fixes signing/versioning. Prepare a checklist, do not submit.

## Unverified claims

- **Symptom:** a report says a device, store or performance result passed.
- **Cause:** inference presented as observation.
- **Recovery:** mark `blocked` or `unverified`, name the missing evidence, and keep the decision open.

## Reporting template

For each failure: platform, device/OS/build, repro steps, expected vs observed, evidence (log/screenshot), suspected cause, whether it is fixed or still open, and which matrix cells remain untested.
