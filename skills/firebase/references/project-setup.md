# Project setup and environments

## Discovery checklist

Run these before proposing changes:

```bash
firebase --version
firebase projects:list
firebase use
cat .firebaserc
cat firebase.json
```

Record the project id behind every alias and every hosting target. Read the
app's SDK versions from the lock file, not from memory.

## Environment separation

| Model | Strength | Risk |
|---|---|---|
| One project per environment (dev/staging/prod) | Clear data and rules isolation | More setup, per-project config |
| Aliases within the CLI | Fast switching | Easy to deploy to the wrong target |
| Multi-site / multi-app targets | One project, several front ends | Target confusion; shared backend data |

Prefer one project per environment for production. Whatever the model, make
the active project visible before any deploy and keep production credentials
off developer machines.

## App registration

- One app entry per platform per environment (web, Android, iOS).
- The web config object (`apiKey`, `authDomain`, `projectId`, `appId`, ...)
  identifies the project; it is not a secret.
- Authorized domains for Auth are environment-specific. Localhost and the
  hosting domains must be listed where the flow needs them.
- Multiple apps in one project are legitimate, but each needs its own config
  and should be named so the environment is unmistakable.

## Product map

| Product | Typical use | Owning skill |
|---|---|---|
| Authentication | Identity, providers, tokens | `firebase-auth` |
| Cloud Firestore | Document data, queries, offline | `firebase-persistence` |
| Realtime Database | Hierarchical sync data | `firebase-persistence` |
| Cloud Storage | Files and media | `object-storage` + rules |
| Cloud Functions | Server logic and triggers | `firebase-operations` |
| Hosting | Static and rewritten content | `firebase-operations` |
| Cloud Messaging | Push delivery | `notifications` |
| App Check | Abuse protection | this skill + `firebase-auth` |
| Remote Config, Analytics, Crashlytics | Product configuration and telemetry | this skill |

Only enable what the product uses. Each enabled product adds rules, quota and
billing surface.

## Config hygiene

- Keep `.firebaserc` aliases meaningful (`default`, `staging`, `production`).
- Do not commit service-account JSON, refresh tokens or privileged keys.
- Generate environment config at build or runtime from the deployment
  environment; never check a production config into a client bundle by
  accident.
- Treat rules and index files as reviewed source code.

## Acceptance criteria

- `firebase use` shows the expected project.
- Each environment has a distinct project id and data set.
- No production credential is present locally or in a client build.
- The app can start against emulators without contacting production.
