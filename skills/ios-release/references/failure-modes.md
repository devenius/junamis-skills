# Failure modes

Load when an upload, processing step, review or release is stuck or rejected.

## Signing and upload

| Symptom | Likely cause | Diagnostic | Recovery |
|---|---|---|---|
| "No profiles for 'com.x' were found" | Profile missing or capability mismatch | `xcodebuild -showBuildSettings`; portal profiles | Regenerate profile; fix bundle ID/team/capability. |
| "Provisioning profile doesn't include signing certificate" | Certificate not installed or profile stale | `security find-identity -v -p codesigning` | Install the correct certificate; regenerate. |
| Entitlement mismatch on upload | Binary requests a capability the profile lacks | `codesign -d --entitlements :-` vs decoded profile | Enable on App ID, regenerate, rebuild. |
| Invalid bundle / missing icon | Asset catalog issues, unsupported architecture | Upload email details | Fix asset catalog; clean build. |
| Build number already used | Reused `CFBundleVersion` | App Store Connect build list | Increment and re-upload. |
| Upload succeeds but build never appears | Processing failure, privacy manifest, export compliance | Email + App Store Connect activity | Fix the cause; re-upload with a new build number. |
| ITMS errors about unsupported SDK | Outdated Xcode/SDK vs current floor | `xcodebuild -version`; requirements page | Upgrade Xcode/SDK. |

## TestFlight

| Symptom | Likely cause | Diagnostic | Recovery |
|---|---|---|---|
| External testers cannot install | Beta review pending, group missing build, compliance missing | TestFlight tab state | Submit beta review; assign group; answer compliance. |
| Internal testers see nothing | Build still processing or not assigned | Build status | Wait for processing; assign to group. |
| Tester crashes only on their device | OS version, device capability, or data state | Crash reports, OS version | Reproduce on a matching device/OS; fix and reship. |
| Build expired | Test window elapsed | Build list | Upload a new build. |

## Review

| Rejection | Likely cause | Recovery |
|---|---|---|
| 2.1 App Completeness | Crash, placeholder, unusable demo account, backend down | Provide a working demo, test the review path, turn on the backend during review. |
| 2.3 Accurate Metadata | Screenshots or description misrepresent the app | Update metadata to match the binary. |
| 2.5.1 Public APIs | Private API or deprecated framework | Replace with public API. |
| 2.5.4 Background modes | Background mode not justified | Remove unused modes; explain legitimate use. |
| 3.1.1 In-App Purchase | Digital features unlocked outside IAP | Use IAP or the applicable entitlement/region rules. |
| 4.2 Minimum functionality | Thin wrapper or repackaged website | Add native functionality or justify. |
| 4.8 Sign in with Apple | Third-party login without the required alternative | Add Sign in with Apple where required. |
| 5.1.1 Data collection | Privacy answers mismatch, no account deletion | Reconcile declarations; implement deletion. |
| 5.1.2 Tracking | ATT prompt or declaration missing | Add ATT and correct declarations. |
| 5.1.5 Location | Unnecessary location use | Remove or justify; add the right purpose string. |
| Guideline 2.3.1 hidden features | Undocumented behavior | Remove or document. |

## Release

| Symptom | Likely cause | Recovery |
|---|---|---|
| Phased release not progressing | Paused/stopped, or crashes cause automatic pause | Inspect App Store Connect; resume or fix. |
| Bad version live | Cannot un-ship | Pause phased release, remove from sale if needed, ship a hotfix, expedite review. |
| Review approved but app not visible | Manual release pending or availability restricted | Release the version; check availability and pricing. |
| Expedited review denied | Not a critical issue | Wait for normal review; prepare a stronger justification. |

## Reporting

State the App Store Connect state, build number and version, the exact error text (redacting secrets), and what you verified. Never claim a build was approved or released without the recorded state.
