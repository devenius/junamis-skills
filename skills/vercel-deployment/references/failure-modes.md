# Failure modes

Load when a deployment problem is in front of you. Each entry: symptom, likely cause, safe diagnostic, recovery.

## Build

| Symptom | Likely cause | Diagnostic | Recovery |
|---|---|---|---|
| Build command not found | Misdetected framework or wrong root | Read settings and `package.json` scripts | Set preset or override command |
| Install fails | Lockfile mismatch, unsupported manager, missing workspace | Compare local/remote lockfile | Align lockfile; pin manager |
| Empty or wrong output | Wrong output directory | Inspect build log | Override output directory |
| Build exceeds 45 minutes | Heavy build, no cache | Read timings | Enable cache, reduce work, use ISR |
| Wrong workspace installed | Monorepo root not set | Check root and install command | Set root; filtered install |

## Environment variables and secrets

| Symptom | Likely cause | Diagnostic | Recovery |
|---|---|---|---|
| Browser value undefined | Not inlined, wrong prefix, dynamic lookup | Check exact name and environment | Use public prefix, static reference, redeploy |
| Server value empty | Wrong environment or type | List variables per environment | Rescope; redeploy |
| Change ignored | Applies only to new deployments | Compare deployment and update times | Redeploy |
| Preview has production secret | Over-broad scope | Review scopes | Rescope; rotate if used |
| Edge variable truncated | 5 KB per-variable limit | Measure size | Shorten or move off Edge |

## Domains

| Symptom | Likely cause | Diagnostic | Recovery |
|---|---|---|---|
| Not resolving | DNS records | Dig the domain | Correct records |
| SSL pending | Verification or conflict | Domain status | Verify; remove conflict |
| Wrong target | Alias elsewhere | Check project domains | Reassign |
| Preview indexed | No `noindex` on branch domain | `curl -I` | Protect or add header |

## Release and rollback

| Symptom | Likely cause | Diagnostic | Recovery |
|---|---|---|---|
| Production broken after release | Untested change | Identify last good deployment | Instant Rollback |
| New pushes ignored after rollback | Auto-assignment disabled | Check production settings | Promote to re-enable |
| No eligible rollback | Deployment deleted or expired | Check list and retention | Restore retention; promote known-good |
| Rollback/promotion rejected | Another job running | Check job status | Wait |
| Rolled-back build stale | Configuration not updated by rollback | Compare variable dates | Redeploy after review |

## Security failures

- A secret printed in logs or a report: stop, remove the output, rotate the credential, then investigate.
- A preview reachable by the public: treat as exposure; enable protection or narrow scope.
- A production promotion by an unauthorized actor: review access roles and audit trail.

## Reporting

State what was observed (with deployment ID, environment and date), what was inferred, and what was not checked. If access is missing, say which access and what you could verify without it.
