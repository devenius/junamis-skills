# Verifying security controls safely

A control is proven by evidence produced in a controlled environment. Prefer tests in a local or staging environment with synthetic data. Never aim exploit traffic or exfiltration attempts at production, a shared environment, or another party's system. Live testing requires separate written authorization and an agreed scope.

## Evidence standard

For every control, record:

1. **What was checked** — the control and the threat it addresses.
2. **Where** — environment, commit or build identifier, configuration source.
3. **How** — the exact command, test name or manual step.
4. **Result** — pass, fail, or unverified, with the observed output.
5. **Limits** — what the check did not cover.

An unrun check is "unverified". Never upgrade it to "passed" by inference.

## Authorization matrix test

The cheapest high-value test is a table of principals against resources.

- Roles: anonymous, ordinary user, another tenant's user, privileged user.
- Actions: read, list, create, update, delete, export, share.
- Expected: allow only where the policy says so.

Implement it as an integration test against the real middleware and data layer, not a mock of the permission function. At minimum, add one test per changed endpoint that asserts a different tenant receives a denial and the owner receives success. Verify the denial is a real authorization decision, not a 404 leaking existence or a 500 hiding a missing check.

## Input and output tests

- Send a value at and beyond each boundary: empty, maximum length, wrong type, invalid encoding, duplicate keys, unexpected nested fields.
- Confirm rejection happens server-side. Bypass the client and call the endpoint directly.
- For stored values, submit a unique marker string and then inspect every rendering context: HTML body, attribute, URL parameter, script block, CSV export, email template, PDF.
- For query construction, trace the call site; a parameterized call behind a string-built helper is still unsafe.

## Session and transport observation

- Read the actual response headers from a staged deployment. Confirm `Set-Cookie` flags, HSTS, content type options and the intended CSP; a framework default is not evidence.
- Confirm the TLS minimum and certificate chain with the platform's configuration output or a local client, not by trusting a documentation page.
- Verify logout and privilege change invalidate the server-side session or token. Replaying the old value is the test.
- Verify CSRF behavior on a state-changing request that omits the token and on one that supplies a token from another session.

## Dependency and configuration evidence

- Run the project's own audit command against the committed lockfile, for example `npm audit`, `pnpm audit`, `yarn npm audit`, `pip-audit` or the ecosystem equivalent. Record the command and the full result, including "no known vulnerabilities" and its date, because the advisory database changes.
- Distinguish "no advisories found" from "dependencies are safe". An audit does not cover unmaintained packages, typosquatting or a compromised maintainer.
- Read the effective runtime configuration, not only the repository file. Environment overrides and platform defaults are common sources of drift.
- For cloud and infrastructure, diff declared state against observed state where the tooling supports it, and review the permission diff of any change.

## Secret scanning

- Scan the changed scope, and the history only with the owner's agreement, for key headers, token prefixes and high-entropy strings.
- Report file, line and type. Never print the value, not even partially, and never paste it into a ticket, chat or report.
- If a live credential is found, stop the audit of that item, notify the owner through the agreed channel, and recommend rotation before further use. Do not test whether the credential works.

## Manual checks that no scanner replaces

- Trace one sensitive request end to end from entry point to data store to response, including logging and error paths.
- Confirm that background jobs and scheduled tasks enforce the same authorization as the API that queued them.
- Confirm that admin and support tooling cannot be reached with an ordinary session, and that impersonation is audited.
- Inspect the deploy and CI configuration for who can change code, secrets and production state.
- Read the error path: what the client sees, what the log keeps, and whether the failure is closed.

## Reporting verification results

Use a small table in the deliverable:

| Control | Environment | Method | Result | Limits |
|---|---|---|---|---|
| Object-level authorization on `GET /invoices/:id` | Local, seeded two tenants | Integration test `invoice-authz.spec` | Pass: owner 200, other tenant 404 | Does not cover export job |

Report failures as findings with evidence. Report unverified items as open questions with the access or decision needed. Do not convert an absent test into a pass.
