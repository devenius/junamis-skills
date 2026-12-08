# Deployment

## Targets

```bash
firebase use                 # show active project/alias
firebase use staging
firebase deploy --only firestore:rules
firebase deploy --only firestore:indexes
firebase deploy --only functions
firebase deploy --only hosting
firebase hosting:channel:deploy preview-name
```

Prefer explicit `--only` targets over a blanket deploy. Confirm the active
project before every command: aliases are the main source of accidental
production changes.

## Order of operations

Dependencies decide the order:

1. Rules and indexes that new code needs.
2. Functions that hosting rewrites or clients call.
3. Hosting (static assets and rewrites) last.
4. Client release only after the backend it depends on is live.

For a breaking rules change, ship code that works with both old and new rules,
then tighten the rules, then remove the old path.

## Hosting configuration

```json
{
  "hosting": {
    "public": "dist",
    "ignore": ["firebase.json", "**/.*", "**/node_modules/**"],
    "cleanUrls": true,
    "trailingSlash": false,
    "redirects": [
      { "source": "/old", "destination": "/new", "type": 301 }
    ],
    "rewrites": [
      { "source": "/api/**", "function": { "functionId": "api", "region": "us-central1" } },
      { "source": "**", "destination": "/index.html" }
    ],
    "headers": [
      { "source": "**/*.@(js|css)", "headers": [{ "key": "Cache-Control", "value": "max-age=31536000,immutable" }] }
    ]
  }
}
```

Priority is: reserved `/__/*` paths, redirects, exact static content,
rewrites, custom 404, default 404. Within redirects and rewrites, the first
matching rule wins, so order them deliberately. Headers are matched before
rewrites.

## Functions configuration

```js
import { onDocumentCreated } from "firebase-functions/v2/firestore";
import { setGlobalOptions } from "firebase-functions/v2";

setGlobalOptions({ region: "us-central1", maxInstances: 10 });

export const onOrder = onDocumentCreated(
  { document: "orders/{orderId}", retry: false },
  async (event) => { /* idempotent handler */ }
);
```

Decide region, runtime, memory, timeout, concurrency, min/max instances and
retry policy explicitly. Retries are at-least-once: make handlers idempotent.
Secrets belong in the Functions secret manager, not in source.

## Preview and verification

- Deploy to a preview channel where possible and exercise the real URL.
- Check function logs and invocation counts.
- Run the post-deploy query or rules test against the target.
- Confirm hosting serves the expected release (`firebase hosting:releases:list`
  or the console history).

## Rollback

| Artifact | Rollback |
|---|---|
| Rules | Redeploy the previous rules file from version control |
| Indexes | Redeploy the previous index file; removal may take time |
| Functions | Redeploy the previous version or roll back in Cloud Run history |
| Hosting | Roll back to the previous release in the console or redeploy the prior build |
| Client | Revert the app release through the store or CDN |

Keep the previous rules/index snapshot and hosting release id before changing
anything. Rollback must itself be verified.

## Billing boundary

Spark projects have hard limits. Blaze enables paid usage and features such as
outbound network for some services. A deploy that adds functions, egress or
scheduled work changes cost. Record the expected impact and the budget alert.

## Pre-deploy checklist

- Active project confirmed and not production by accident.
- Reviewed diff of rules, indexes, functions and hosting config.
- Emulator tests pass.
- Backup or rollback artifact exists.
- Budget and alerts in place.
- Owner available to watch the release.
