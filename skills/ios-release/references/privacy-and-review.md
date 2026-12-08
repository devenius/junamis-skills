# Privacy and review

Load when preparing privacy declarations, export compliance or a review response.

## Privacy declarations: four places that must agree

1. **`Info.plist` purpose strings** for every protected API (camera, microphone, location, contacts, tracking, etc.).
2. **`PrivacyInfo.xcprivacy`** for collected data, tracking and required-reason APIs.
3. **App Store Connect App Privacy answers** for data types collected, whether linked to the user, and whether used for tracking.
4. **Third-party SDK behavior** and their own manifests.

Mismatch is the usual rejection cause. The binary is the truth; declarations must describe it.

## Purpose strings

- Specific and honest: "Camera access is used to scan receipts" beats "needs camera".
- Present for every API the app or its SDKs call.
- Localized if the app is localized.

## Privacy manifest

```xml
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>NSPrivacyTracking</key>
  <false/>
  <key>NSPrivacyAccessedAPITypes</key>
  <array>
    <dict>
      <key>NSPrivacyAccessedAPIType</key>
      <string>NSPrivacyAccessedAPICategoryUserDefaults</string>
      <key>NSPrivacyAccessedAPITypeReasons</key>
      <array><string>CA92.1</string></array>
    </dict>
  </array>
</dict>
</plist>
```

Reason codes are specific to the API category and change over time. Verify them against Apple's current required-reason documentation rather than copying an example. Add the manifest to each target that needs it, including extensions.

## Tracking

If you track users across apps or websites owned by other companies, or share data with a data broker:

- declare tracking in the manifest (`NSPrivacyTracking`, `NSPrivacyTrackingDomains`);
- show the AppTrackingTransparency prompt;
- answer App Privacy "used for tracking";
- do not access the advertising identifier without permission.

If you do not track, say so consistently everywhere.

## Account deletion

Apps that let users create accounts must let them delete the account in the app (App Store Review Guideline 5.1.1 and Apple's 2022 requirement). Provide:
- a discoverable path in settings;
- a confirmation and a clear explanation of what is deleted;
- server-side deletion, not just sign-out;
- handling of subscriptions and legal retention.

## Export compliance / encryption

Every submission asks about encryption. Common cases:
- Uses only Apple-provided OS encryption or exempt protocols (HTTPS): usually exempt but you must answer.
- Implements custom cryptography: documentation and possibly a CCATS/self-classification are needed.

Getting this wrong blocks TestFlight and App Store processing. If unsure, the owner's legal/export contact decides; do not guess.

## App Review Guidelines map

| Guideline area | Typical iOS issue |
|---|---|
| 1.x Safety | User-generated content moderation, kids category, medical claims. |
| 2.1 Completeness | Placeholders, crashes, demo account missing. |
| 2.3 Accurate metadata | Screenshots/description not matching the app. |
| 2.5 Software requirements | Private APIs, background misuse, web browsing without WebKit. |
| 3.1 Payments | Unlocking digital features outside In-App Purchase where required. |
| 4.2 Minimum functionality | Thin wrapper, website clone. |
| 4.8 Sign in with Apple | Required for some third-party login configurations. |
| 5.1 Privacy | Data collection, permissions, account deletion, tracking. |

The full guidelines are the authority: https://developer.apple.com/app-store/review/guidelines/

## Review notes

Include:
- what changed and where to look;
- credentials for a demo account (or approved demo mode);
- hardware or configuration needed;
- explanations for non-obvious features;
- anything that might look like a private API or background misuse.

## Responding to rejection

1. Read the exact guideline and message.
2. Reproduce the issue.
3. Fix or provide evidence (screenshots, screen recording, server logs without secrets).
4. Reply in Resolution Center with what changed and how to verify.
5. Resubmit.

Do not argue without evidence, and do not resubmit the identical binary hoping for another reviewer.

## Accessibility declarations

App Store Connect now asks about accessibility features (VoiceOver, Voice Control, Larger Text, contrast, reduced motion, captions, audio descriptions). Answer accurately; these become Accessibility Nutrition Labels. Verify with real assistive technology.
