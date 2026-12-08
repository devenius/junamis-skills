# TestFlight and store

Load when distributing a beta or preparing an App Store submission.

## TestFlight

Facts from Apple's TestFlight page (2026-12-08):

- Up to 100 internal testers (team roles: Account Holder, Admin, App Manager, Developer, Marketing) and up to 10,000 external testers.
- Up to 100 builds can be shared, and multiple builds can test at once.
- Testers can use up to 30 devices.
- Internal testing can start after processing; external testers require the first build to go through TestFlight App Review.
- Groups organize testers and builds. Public links enroll testers without knowing their addresses.

Workflow:

1. Archive/upload a build with a unique build number.
2. Answer export compliance (encryption) or the build stays blocked.
3. Add "What to Test" and a beta description.
4. Assign the build to an internal group and smoke-test.
5. Create an external group, assign the build, submit for beta review.
6. Collect feedback and crash reports from App Store Connect.
7. Expired or superseded builds stop being installable; plan the test window.

Common blockers: missing export compliance, no beta review, wrong group assignment, build still processing, expired build.

## App Store submission

### Metadata

| Item | Notes |
|---|---|
| App name / subtitle | Limits and trademark rules apply; keep it accurate. |
| Description / promotional text / keywords | Describe the actual app, not planned features. |
| Screenshots | Required size classes; show the app in use, not just a splash screen. |
| App preview | Optional video capture of the app. |
| Category | Primary/secondary; must fit. |
| Age rating | Answer the questionnaire honestly. |
| Support / marketing URLs | Must work. |
| Privacy policy URL | Required where data is collected. |
| Review notes | Specific new features, test paths, demo account, hardware needs. |
| Demo account | Required for login-gated apps, or an approved demo mode. |
| In-App Purchases | Must be complete, visible and reviewable. |

### Submission flow

1. Create or reuse the app record and confirm bundle ID.
2. Attach the processed build.
3. Complete "App Privacy" answers.
4. Fill export compliance.
5. Add screenshots and metadata for each localization you ship.
6. Set release mode: manual, automatic, or phased.
7. Submit for review.
8. Respond in Resolution Center with evidence, not guesses.
9. After approval, release (or let it release), and monitor.

## Release options

- **Manual release**: approve after review; useful for coordination.
- **Automatic release**: goes live on approval.
- **Phased release**: gradual rollout over seven days (percentages managed by Apple); can pause, resume or stop in App Store Connect. Use it for a major version, not for a critical hotfix.

## Rollback reality

You cannot un-ship an installed build. The levers are:

1. Pause or halt a phased release.
2. Remove the version from sale (temporary; affects availability).
3. Ship a fixed build; request expedited review if the issue is severe.
4. Server-side feature flags or remote config to disable a broken feature.

Write the criteria and the owner for each lever before release.

## Version trains

- A new marketing version creates a new train.
- You can have one version in review and one in TestFlight at a time, within Apple's rules.
- Rejected versions stay open for a resubmission with the same build or a new one.
- Keep release notes ("What's New") specific.

## Verification

- Confirm the build number attached to the submitted version.
- Confirm the screenshots and description match the binary.
- Confirm the demo account works on a fresh device.
- Record the App Store Connect state after each action (Waiting for Review, In Review, Pending Developer Release, Ready for Sale, Rejected).
