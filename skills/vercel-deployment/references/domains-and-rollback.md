# Domains and rollback

Load when attaching or debugging a domain, or when promoting, rolling back or undoing a rollback.

## Domains

A domain maps a human name to the deployment through DNS. Vercel serves from an anycast network; the records you need are shown in the project's Domains settings for that project.

Steps:

1. Add the domain to the project.
2. Create the DNS records Vercel shows (apex and subdomains differ; a common pattern is an A record for the apex and a CNAME for `www`).
3. Choose whether to use Vercel nameservers or keep external DNS. Both work if records are correct.
4. Wait for verification, then SSL issuance.
5. Confirm with `curl -I https://<domain>` and check status and headers.

Common problems:

| Problem | Cause | Fix |
|---|---|---|
| Domain does not resolve | Missing or wrong A/CNAME/NS records | Compare required and actual DNS |
| SSL not issued | Verification pending, conflicting records, CAA | Complete verification; remove conflicts |
| Domain points to old site | Alias still on another deployment or external host | Reassign in project settings |
| Preview indexed | Branch-assigned domain lacks `noindex` | Protect the domain or add the header |

Domain limits: Hobby 50 per project; Pro and Enterprise have soft limits that can be raised.

## Promotion

- **Promote a preview**: Vercel rebuilds it with Production variables, then assigns production domains. The preview's variables do not carry over.
- **Stage a production deployment**: disable auto-assignment of custom production domains so a production-branch build waits for manual promotion. This verifies the real production build without rebuilding.
- **Rolling Releases** (Pro and Enterprise) send a new deployment to a percentage of traffic before full promotion.

Only one rollback or promotion runs per project at a time.

## Instant Rollback

Instant Rollback points production domains at a previous deployment.

- Eligible: deployments previously aliased to a production domain. Most previews are not eligible.
- Hobby: the immediately previous deployment. Pro and Enterprise: any eligible deployment.
- The restored deployment keeps its build-time configuration; environment variable changes since then are not applied.
- Cron job definitions are restored from the target deployment; the project's "Disable Cron Jobs" setting persists.
- Custom aliases are not restored unless they were on the target deployment.
- After a rollback, auto-assignment of production domains is turned off, so new pushes do not replace it.

Eligibility lasts only while the deployment is retained. Deleting a deployment, manually or by retention policy, removes it as a target. Retention counts from creation, and some deployments are kept past the interval. Set a longer production retention if history matters.

## Undo a rollback

Promote a deployment from the dashboard or run:

```bash
vercel promote [deployment-id or url]
```

This re-enables auto-assignment. Only one job runs at a time; the API returns `409 Conflict` if another is in progress, and a job older than three minutes is treated as stale.

## Pre-change checklist

- [ ] Current production deployment ID and URL recorded.
- [ ] Last known-good deployment identified and still retained.
- [ ] Domains that will move listed.
- [ ] Environment variables unchanged or their effect understood.
- [ ] External APIs, databases and CMS compatibility considered.
- [ ] Owner notified and change window agreed.
- [ ] Post-change verification request defined.
