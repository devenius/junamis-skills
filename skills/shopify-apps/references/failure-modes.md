# App failure modes

## When to load this reference

Load when an embedded app, extension, Function, deploy, billing flow or review submission misbehaves and you need a cause, evidence and recovery.

## Authentication and sessions

| Symptom | Likely cause | Evidence | Recovery |
|---|---|---|---|
| Works in normal Chrome, fails incognito | Cookies or local storage used for auth | Network trace; no ID token | Move to ID-token validation and token exchange |
| `401` after a while | ID token or access token expired | `exp`, `expires_in` | Fetch a fresh ID token; refresh the offline token |
| Request acts on the wrong shop | Shop taken from a query parameter | `dest`/`iss` not checked | Derive shop from the verified token; reject mismatches |
| Staff member sees data they should not | Offline token used for a user action | Token type in the request path | Use an online token for interactive work |
| Background job fails after an hour | Expiring offline token not refreshed | Token expiry logs | Refresh with the rotating refresh token; handle rotation |
| Refresh loop | Acquire and refresh run concurrently | Two token writes for one shop | Serialize per shop; use the newest refresh token |

## Extensions and Functions

| Symptom | Likely cause | Evidence | Recovery |
|---|---|---|---|
| Extension blank in admin | Wrong API version or target | `shopify.extension.toml`; dev console | Update version/target and redeploy |
| Deploy rejected for size | Bundle over 64 KB compressed | Build output | Remove dependencies, measure compressed size |
| Extension cannot reach backend | CORS, missing route or token misuse | Network tab | Add an authorized route; never ship the Admin token |
| Function timeout on big carts | Slow language or heavy input query | Replay output, timing | Move to Rust, shrink the input query |
| Function output ignored | Wrong operations shape | Replay result vs schema | Match the Function API output schema |
| Function not running | Not activated or wrong target | Admin configuration | Activate it for the store |
| Checkout customization missing | Built on deprecated `checkout.liquid` or script tags | Theme/checkout settings | Rebuild as checkout UI extension or Function |

## Deploy and versions

| Symptom | Likely cause | Evidence | Recovery |
|---|---|---|---|
| `deploy` fails | Invalid TOML, missing scope approval, outdated extension version | CLI error | Fix config; request approval; update versions |
| Version not live | Release blocked by extension review | Review status | Submit the extension and wait, or revert |
| Old behavior persists | Stores not yet upgraded | Time since deploy | Wait; confirm the active version |
| CI deploy fails | Missing CI token or wrong app | Pipeline log | Configure the token and app ID; never commit it |

## Billing

| Symptom | Likely cause | Evidence | Recovery |
|---|---|---|---|
| Charge re-prompts after reinstall | Approval not persisted/checked | Subscription query | Check active subscription before creating one |
| Merchant cannot downgrade | No plan-change path | UI and Billing calls | Add upgrade/downgrade without reinstall |
| Charge declined and stuck | Declined state not handled | Charge status | Allow retry and a clear explanation |
| Off-platform charge | Bypassed Shopify billing | Payment records | Move all app charges to App Pricing or the Billing API |

## Review

| Symptom | Likely cause | Evidence | Recovery |
|---|---|---|---|
| Rejected: auth | Session tokens not used, or UI before OAuth | Reviewer notes; incognito test | Fix the flow and retest |
| Rejected: REST usage | REST calls in a new public app | Code search | Migrate to GraphQL |
| Rejected: scope | Unjustified sensitive scope | Declared scopes | Remove or justify with a real feature |
| Paused | Core functionality unreachable | Reviewer email | Fix blockers and resubmit |
| Automated check fails | TLS, listing, screencast or test credentials | Review page | Fix the item and rerun checks |
| Submission blocked by limits | Another app in review or too few paid installs | Dashboard | Finish the current app; grow installs |

## Reporting a blocked app

Include app type and distribution, extension types and versions, Admin API version, the exact CLI command, the full error, the store plan, and what has been tested. Redact access tokens, client secrets, customer data and store-identifying details. Distinguish a local `shopify app dev` result from an on-device deploy.
