# Failure modes

Load when something is broken or a change is risky. Each entry gives the symptom, likely cause, a safe diagnostic and recovery.

## Build and configuration

| Symptom | Likely cause | Diagnostic | Recovery |
|---|---|---|---|
| Build command not found | Framework misdetected or wrong root | Read build settings and `vercel.json`; check `package.json` scripts | Set framework preset or override the command |
| Install failure | Lockfile mismatch, unsupported package manager, missing workspace | Compare local and remote lockfiles; check package manager support | Align lockfile; pin package manager; use Corepack if intended |
| Output directory empty | Wrong output directory or build wrote elsewhere | Inspect build log and output path | Override output directory; fix build |
| Build times out | 45-minute build limit, heavy build | Read build log timings | Enable build cache, reduce work, use ISR for large page sets |
| Wrong workspace installed | Monorepo root not set | Check root directory and install command | Set root directory; use filtered installs |

## Environment variables and secrets

| Symptom | Likely cause | Diagnostic | Recovery |
|---|---|---|---|
| Browser variable undefined | Not inlined at build, wrong prefix, dynamic lookup | Check the full variable name and environment | Use the framework's public prefix, reference statically, redeploy |
| Function variable empty | Wrong environment scope or type | List variables for the environment; check `VERCEL_ENV`/`VERCEL_TARGET_ENV` | Rescope and redeploy |
| Change has no effect | Variables apply only to new deployments | Compare deployment date and variable update | Redeploy |
| Secret visible in logs | Logging the value, Config instead of Secret | Search logs and code | Remove logging, rotate, switch to Secret |

## Domains

| Symptom | Likely cause | Diagnostic | Recovery |
|---|---|---|---|
| Domain not resolving | DNS records wrong or not propagated | Compare required records with actual DNS | Correct A/CNAME/NS records |
| SSL not issued | Verification pending or conflicting records | Check domain status in dashboard | Complete verification; remove conflicting records |
| Preview indexed | Custom branch domain lacks `noindex` | `curl -I` and check headers | Protect the domain or add the header |

## Runtime and limits

| Symptom | Likely cause | Diagnostic | Recovery |
|---|---|---|---|
| `504 FUNCTION_INVOCATION_TIMEOUT` | Work exceeds maximum duration | Read duration config and log timing | Raise duration within plan, reduce work, stream, or use a workflow |
| Out of memory | Memory below need | Check configured memory and error | Raise memory within plan; reduce allocations |
| `FUNCTION_PAYLOAD_TOO_LARGE` | Request above 4.5 MB default | Measure request size | Stream/chunk; evaluate the larger-body beta if eligible |
| Cold start spike | Archived function unarchived | Correlate traffic gap with latency | Keep warm if justified; reduce bundle; accept tradeoff |
| Edge API missing | Node.js API used on Edge | Check `EdgeRuntime` and imports | Remove unsupported API or switch runtime |

## Caching and ISR

| Symptom | Likely cause | Diagnostic | Recovery |
|---|---|---|---|
| Stale page | CDN hit or ISR not revalidated | Inspect response headers and revalidation trigger | Purge CDN or revalidate ISR deliberately |
| Inconsistent content across regions | Revalidation scope or tag scope misunderstood | Check tag scope and deployment | Use tag-based revalidation where appropriate |
| Revalidation loops | Failing regeneration | Read function logs for the revalidation path | Fix the generator; stale content is served with a short retry TTL |

## Release and rollback

| Symptom | Likely cause | Diagnostic | Recovery |
|---|---|---|---|
| Bad production release | Untested change promoted | Identify last good deployment | Instant Rollback to an eligible deployment |
| New pushes not going live after rollback | Auto-assignment disabled by rollback | Check production settings | Promote a deployment to re-enable |
| Rollback target missing | Deployment deleted or retention expired | Check deployment list and retention | Restore retention; promote a known-good build |
| Rollback rejected | One rollback or promotion in progress | Check job status | Wait for the job to finish |

## Reporting blocked work

When access, plan features, logs or an owner decision are missing, say exactly what is missing, what you could still verify, and what you did not. Never substitute a plausible number or claim an unrun check passed.
