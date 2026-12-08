# Device tokens

A push token is an address for one app on one device (or a web subscription for one browser profile). It is not a user ID, not permanent, and not globally unique across environments.

## Lifecycle

| Stage | What to do |
|---|---|
| Register | Obtain the token from the client SDK on launch and when it changes. |
| Validate | Confirm platform, environment (sandbox/production), app version and installation ID. |
| Store | Key by token, link to user and installation, record created/last-seen. |
| Refresh | Replace on rotation; keep the old one briefly to avoid a gap. |
| Prune | Remove on permanent invalid responses (`UNREGISTERED`, `410`, invalid token). |
| Delete | On logout, uninstall, or user request, subject to retention policy. |

## Storage model

```
device_token(pk: token_hash, platform, environment, app_version,
             installation_id, user_id, created_at, last_seen_at, status)
```

- Hash or encrypt the token at rest if your threat model requires it; you still need the raw value to send.
- One user can have many tokens; one token should map to one user/installation at a time. Reassignment on shared devices is a real problem: handle logout/login explicitly.
- Web subscriptions include the endpoint plus `p256dh` and `auth`; store them together and treat all three as secret.

## Multi-device and multi-platform

- Send to all active tokens for a user, or to a preferred device? Decide per event.
- Collapse across devices with a tag so a user with a phone and a tablet does not get two alerts for one event.
- Track which token produced which status so a bad device does not hide a good one.

## Common mistakes

- Caching a token forever on the client. Apple explicitly says tokens can change after restore, reinstall or OS update; re-register on launch.
- Using a sandbox token in production.
- Treating a token as a stable user identifier.
- Keeping invalid tokens because deletion feels risky.
- Sending to every historical token for a user.
- Not deleting tokens on logout, leaking notifications to the next user of a shared device.

## Testing

Simulate: first registration, token rotation, invalid token, logout/login, uninstall, multiple devices, sandbox vs production. Record which platform and OS version each case was tested on.
