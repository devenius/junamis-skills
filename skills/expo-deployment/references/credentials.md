# Signing credentials

## When to load this reference

Load when reviewing iOS or Android signing, deciding between EAS-managed and local credentials, planning custody and rotation, or responding to a suspected credential leak.

## Credential map

| Platform | Credential | Consequence if lost |
|---|---|---|
| iOS | Distribution certificate and provisioning profile | Cannot sign or update the existing App Store app without recovery through Apple |
| iOS | App Store Connect API key or Apple ID session | Submission blocked; account security risk if exposed |
| Android | Upload keystore | Cannot upload updates under the same app identity |
| Android | Play App Signing app-signing key | Managed by Google for enrolled apps; the upload key is the operational secret |
| Android | Google service-account key | Submission to Play Console blocked or account risk |
| EAS | Expo account access and project permissions | Build/update/submit control lost or misused |

## EAS-managed versus local

- **EAS-managed.** EAS generates and stores credentials for the project. Convenient and reduces local copies, but the Expo account becomes a high-value target and custody/backup must still be planned.
- **Local.** The project owner supplies credentials. More control and more risk: files must not be committed, copied into build contexts or pasted into logs.
- **Mixed.** Some credentials managed, some local. Document which is which per platform; an ambiguous state is a release risk.

## Non-negotiable rules

- Never print, copy, echo or commit a keystore, password, certificate, provisioning profile, API key or service-account JSON.
- Never place signing material in `eas.json`, `app.config.*`, `EXPO_PUBLIC_*` or a build log.
- The agent does not use production signing credentials, submit to a store or approve a release.
- Verify existence and validity without exposing the value: check the EAS credentials page or the owner's report, not the secret itself.
- If a secret is exposed: stop, remove it, rotate it through the platform's process, migrate to EAS secrets or a secret manager, and audit build logs and access.

## Custody checklist

- Named human owner and backup owner for each credential.
- Secure storage outside the repository, with access logging where available.
- Expiry tracking for certificates, provisioning profiles and API keys.
- Tested recovery path before a release, not during one.
- Rotation plan that accounts for existing installed apps and store review latency.
- Build logs reviewed for accidental secret output.

## Owner handoff

The agent may prepare the profile, confirm the identifier and describe which credential type is required. The owner performs production signing and submission. Record only that the credential was valid per the owner, never the credential value.

## Sources

- Expo, *Submit to app stores* (modified 2026-11-04): signed binary requirements and submission flow. Accessed 2026-12-08.
- Expo, *App version management* (modified 2026-11-02): build identity and version fields. Accessed 2026-12-08.
- Google Play Console Help, *Prepare and roll out a release* (living document): Play App Signing and upload identity. Accessed 2026-12-08.
- Apple, *App Review Guidelines* (living document): signed submission and review requirements. Accessed 2026-12-08.
